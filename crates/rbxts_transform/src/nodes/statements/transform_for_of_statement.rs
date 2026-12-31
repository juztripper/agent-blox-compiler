//! `nodes/statements/transformForOfStatement.ts`: `for (x of iterable)` as a generic `for` loop, bound by the kind of
//! iterable, and `for (i of $range(a, b))` as a numeric `for` loop.

use rbxts_luau::{AnyIdentifier, AssignmentOperator, BinaryOperator, Expr, Stmt, TemporaryIdentifier, create, globals};
use tsrs_ast::{Kind, Node};
use tsrs_checker::{ElementFlags, SignatureKind, Type, TypeFlags};
use tsrs_core::P;

use crate::classes::macro_manager::symbol_names;
use crate::classes::prereqs::{Prereqs, temp_id};
use crate::classes::transform_state::TransformState;
use crate::nodes::binding::transform_array_assignment_pattern::transform_array_assignment_pattern;
use crate::nodes::binding::transform_array_binding_pattern::is_omitted_binding_element;
use crate::nodes::binding::transform_assignment_pattern_element::transform_assignment_pattern_target;
use crate::nodes::binding::transform_binding_name::transform_binding_name;
use crate::nodes::binding::transform_object_assignment_pattern::transform_object_assignment_pattern;
use crate::nodes::expressions::transform_expression::transform_expression;
use crate::nodes::transform_initializer::transform_initializer;
use crate::nodes::transform_statement_list::transform_body;
use crate::nodes::transform_writable::transform_writable_expression;
use crate::plugins::live::LiveFrame;
use crate::shared::diagnostics::errors;
use crate::util::array_binding_pattern_contains_hoists::array_like_expression_contains_spread;
use crate::util::break_if::break_if;
use crate::util::convert_to_indexable_expression::convert_to_indexable_expression;
use crate::util::create_hoist_declaration::create_hoist_declaration;
use crate::util::create_spread_loop::add_unsupported_iteration_diagnostic;
use crate::util::early_exits::EarlyExits;
use crate::util::ensure_transform_order::ensure_transform_order;
use crate::util::generator_loops::close_generator;
use crate::util::get_literal_number_value::get_literal_number_value;
use crate::util::symbols::{check_unvalidated_loop_name, validate_identifier};
use crate::util::traversal::skip_downwards;
use crate::util::types::{
    get_first_defined_symbol, is_array_type, is_definitely_type, is_generator_type,
    is_iterable_function_lua_tuple_type, is_iterable_function_type, is_map_type, is_set_type, is_shared_table_type,
    is_string_type,
};
use crate::util::value_to_id_str::value_to_id_str;

fn is_variable_declaration_list(node: P<Node>) -> bool {
    node.kind() == Kind::VariableDeclarationList
}

/// The name of the (only) declaration of a `for (const x of …)` initializer.
fn first_declaration_name(initializer: P<Node>) -> P<Node> {
    initializer.as_variable_declaration_list().declarations.nodes()[0].as_variable_declaration().name
}

/// `transformForInitializerExpression`: assigns `value` to an expression initializer (`for (x of …)`).
fn transform_for_initializer_expression(
    state: &mut TransformState<'_>,
    initializer: P<Node>,
    initializers: &mut Vec<Stmt>,
    value: Expr,
) {
    let mut prereqs = Prereqs::new();
    match initializer.kind() {
        Kind::ArrayLiteralExpression => {
            let parent_id = prereqs.push_to_var_if_non_id(value, "binding");
            transform_array_assignment_pattern(state, &mut prereqs, initializer, parent_id);
        }
        Kind::ObjectLiteralExpression => {
            let parent_id = prereqs.push_to_var_if_non_id(value, "binding");
            transform_object_assignment_pattern(state, &mut prereqs, initializer, parent_id);
        }
        _ => {
            let expression = transform_writable_expression(state, &mut prereqs, initializer, false);
            prereqs.push(create::assignment(expression, AssignmentOperator::Assign, value));
        }
    }
    initializers.extend(prereqs.statements);
}

/// `transformForInitializer`: the identifier the loop value is bound to, with what binds it to the initializer pushed
/// to `initializers`.
fn transform_for_initializer(
    state: &mut TransformState<'_>,
    initializer: P<Node>,
    initializers: &mut Vec<Stmt>,
) -> AnyIdentifier {
    if is_variable_declaration_list(initializer) {
        return transform_binding_name(state, first_declaration_name(initializer), initializers, None);
    }
    let is_pattern = matches!(initializer.kind(), Kind::ArrayLiteralExpression | Kind::ObjectLiteralExpression);
    let value_id = temp_id(if is_pattern { "binding" } else { "v" });
    transform_for_initializer_expression(state, initializer, initializers, value_id.clone().into());
    AnyIdentifier::Temporary(value_id)
}

/// The pattern a map or `LuaTuple` loop binds in line (`for (const [k, v] of …)`, `for ([k, v] of …)`): its elements
/// are the loop variables.
fn in_line_pattern(initializer: P<Node>) -> Option<P<Node>> {
    let pattern =
        if is_variable_declaration_list(initializer) { first_declaration_name(initializer) } else { initializer };
    (matches!(pattern.kind(), Kind::ArrayBindingPattern | Kind::ArrayLiteralExpression)
        && !array_like_expression_contains_spread(pattern))
    .then_some(pattern)
}

/// rbxts-rs: the names that an [`in_line_pattern`] declares, which roblox-ts doesn't validate.
fn check_in_line_names(state: &mut TransformState<'_>, initializer: P<Node>) {
    let Some(pattern) = in_line_pattern(initializer) else { return };
    for &element in pattern.elements() {
        if element.kind() == Kind::BindingElement
            && let Some(name) = element.as_binding_element().name()
            && name.kind() == Kind::Identifier
        {
            check_unvalidated_loop_name(state, name);
        }
    }
}

/// `tryInlinePattern`: the loop variables of an [`in_line_pattern`].
fn try_inline_pattern(
    state: &mut TransformState<'_>,
    initializer: P<Node>,
    initializers: &mut Vec<Stmt>,
) -> Option<Vec<AnyIdentifier>> {
    let pattern = in_line_pattern(initializer)?;
    let mut ids = Vec::new();
    for &element in pattern.elements() {
        if is_omitted_binding_element(element) {
            ids.push(AnyIdentifier::Temporary(temp_id("")));
        } else if element.kind() == Kind::BindingElement {
            let binding = element.as_binding_element();
            let name = binding.name().expect("a binding element has a name");
            ids.push(transform_binding_name(state, name, initializers, binding.initializer()));
        } else {
            let value = temp_id("binding");
            let mut value_prereqs = Prereqs::new();
            let mut element = skip_downwards(element);
            if element.kind() == Kind::BinaryExpression {
                let binary = element.as_binary_expression();
                value_prereqs.push(transform_initializer(state, value.clone().into(), skip_downwards(binary.right())));
                element = skip_downwards(binary.left);
            }

            // the default can read the previous value or change the assignment target
            let mut bindings = Prereqs::new();
            transform_assignment_pattern_target(state, &mut bindings, element, value_prereqs, value.clone().into());
            initializers.extend(bindings.statements);
            ids.push(AnyIdentifier::Temporary(value));
        }
    }
    Some(ids)
}

/// The type of the tuple that each call of an `IterableFunction<LuaTuple<T>>` returns, when it has a fixed length.
fn get_fixed_tuple(state: &mut TransformState<'_>, t: P<Type>) -> Option<P<Type>> {
    // an alias may hide the LuaTuple type arguments and a bounded generic may have no fixed width
    let signature = *state.checker.get_signatures_of_type_exported(t, SignatureKind::Call).first()?;
    let result = state.checker.get_return_type_of_signature_exported(signature);
    if !result.flags().intersects(TypeFlags::Intersection) {
        return None;
    }
    let row = result.types().iter().copied().find(|&part| tsrs_checker::is_tuple_type_exported(part))?;
    let tuple = row.target()?;
    (!tuple.as_tuple_type().combined_flags().intersects(ElementFlags::Variable)).then_some(tuple)
}

/// `getFixedTupleIds`: one temporary per element, named after its label.
fn get_fixed_tuple_ids(tuple: P<Type>) -> Vec<TemporaryIdentifier> {
    let element_name = |declaration: Option<P<Node>>| {
        let name = declaration?.name()?;
        (name.kind() == Kind::Identifier && rbxts_luau::is_valid_identifier(name.text())).then(|| name.text())
    };
    tuple
        .as_tuple_type()
        .element_infos()
        .iter()
        .map(|info| temp_id(element_name(info.labeled_declaration()).unwrap_or("element")))
        .collect()
}

/// `prependBindingHoists`: declares the pattern's names that a default uses before they are bound.
fn prepend_binding_hoists(state: &mut TransformState<'_>, initializer: P<Node>, bindings: &mut Vec<Stmt>) {
    if let Some(hoists) = create_hoist_declaration(state, initializer) {
        bindings.insert(0, hoists);
    }
}

/// `transformTupleWhileLoop`: calls the iterator itself, for tuples that a `for … in` loop cannot bind.
fn transform_tuple_while_loop(
    state: &mut TransformState<'_>,
    mut prereqs: Prereqs,
    initializer: P<Node>,
    expression: Expr,
    statements: Vec<Stmt>,
) -> Vec<Stmt> {
    let name = value_to_id_str(&expression);
    let iterator = prereqs.push_to_var(expression, if name.is_empty() { "iterFunc" } else { &name });
    let mut bindings = Vec::new();
    let value = transform_for_initializer(state, initializer, &mut bindings);
    let first = create::computed_index(value.clone().into(), create::number(1.0));

    // a nil first return stops iteration before the assignment target or defaults run
    let mut body = vec![
        create::local(value, Some(create::array(vec![create::call(iterator, Vec::new())]))),
        break_if(create::binary(first, BinaryOperator::Eq, Expr::Nil)),
    ];
    prepend_binding_hoists(state, initializer, &mut bindings);
    body.extend(bindings);
    body.extend(statements);
    prereqs.push(create::while_stmt(create::bool(true), body));
    prereqs.statements
}

/// The body of a loop over a generator can leave the loop before the generator is done.
fn is_left_early(body: P<Node>) -> bool {
    let exits = EarlyExits::of(body);
    exits.breaks || exits.returns
}

/// Loops over a generator. rbxts-rs: roblox-ts writes `for _result in iterator.next do`, but Luau doesn't let the
/// iterator of a `for … in` loop wait, and `next()` waits when the generator's body does.
fn transform_generator_loop(
    state: &mut TransformState<'_>,
    mut prereqs: Prereqs,
    node: P<Node>,
    mut expression: Expr,
    statements: Vec<Stmt>,
) -> Vec<Stmt> {
    let for_of = node.as_for_in_or_of_statement();
    let initializer = for_of.initializer;
    let iterator = state.generator_loops.get(&node).cloned();
    if let Some(iterator) = &iterator {
        prereqs.push(create::local(iterator.clone(), Some(expression)));
        expression = iterator.clone().into();
    }
    let next = prereqs.push_to_var(create::property(convert_to_indexable_expression(expression), "next"), "next");
    let result = temp_id("result");
    let mut bindings = Vec::new();
    bind_value(state, initializer, &mut bindings, create::property(result.clone().into(), "value"));
    prepend_binding_hoists(state, initializer, &mut bindings);

    let mut body = vec![
        create::local(result.clone(), Some(create::call(next, Vec::new()))),
        break_if(create::property(result.into(), "done")),
    ];
    body.extend(bindings);
    body.extend(statements);
    prereqs.push(create::while_stmt(create::bool(true), body));
    if let Some(iterator) = iterator
        && EarlyExits::of(for_of.statement).breaks
    {
        prereqs.push(create::call_statement(close_generator(state, node, iterator)));
    }
    prereqs.statements
}

/// How a value of the expression's type is iterated.
#[derive(Clone, Copy, PartialEq, Eq)]
enum LoopKind {
    Array,
    Set,
    Map,
    String,
    IterableFunctionLuaTuple,
    IterableFunction,
    Generator,
    Unsupported,
}

fn loop_kind_of(state: &mut TransformState<'_>, t: P<Type>) -> LoopKind {
    if is_definitely_type(state, t, &[&is_array_type]) {
        LoopKind::Array
    } else if is_definitely_type(state, t, &[&is_set_type]) {
        LoopKind::Set
    } else if is_definitely_type(state, t, &[&is_map_type]) || is_definitely_type(state, t, &[&is_shared_table_type]) {
        LoopKind::Map
    } else if is_definitely_type(state, t, &[&is_string_type]) {
        LoopKind::String
    } else if is_definitely_type(state, t, &[&is_iterable_function_lua_tuple_type]) {
        LoopKind::IterableFunctionLuaTuple
    } else if is_definitely_type(state, t, &[&is_iterable_function_type]) {
        LoopKind::IterableFunction
    } else if is_definitely_type(state, t, &[&is_generator_type]) {
        LoopKind::Generator
    } else {
        LoopKind::Unsupported
    }
}

/// `bindValue`: binds the initializer to a derived value, which must be available before any nested bindings read it.
fn bind_value(state: &mut TransformState<'_>, initializer: P<Node>, initializers: &mut Vec<Stmt>, value: Expr) {
    if is_variable_declaration_list(initializer) {
        let mut bindings = Vec::new();
        let left = transform_binding_name(state, first_declaration_name(initializer), &mut bindings, None);
        initializers.push(create::local(left, Some(value)));
        initializers.extend(bindings);
    } else {
        transform_for_initializer_expression(state, initializer, initializers, value);
    }
}

/// `bindTuple`: loops over `elements` and binds the initializer to an array of them.
fn bind_tuple(
    state: &mut TransformState<'_>,
    initializer: P<Node>,
    initializers: &mut Vec<Stmt>,
    elements: Vec<TemporaryIdentifier>,
) -> Vec<AnyIdentifier> {
    let values = elements.iter().cloned().map(Expr::TemporaryIdentifier).collect();
    bind_value(state, initializer, initializers, create::array(values));
    elements.into_iter().map(AnyIdentifier::Temporary).collect()
}

/// `findRangeMacro`: the loop's `$range(…)` call.
fn find_range_macro(state: &mut TransformState<'_>, node: P<Node>) -> Option<P<Node>> {
    let expression = skip_downwards(node.as_for_in_or_of_statement().expression);
    if expression.kind() == Kind::CallExpression {
        let callee_type = state.get_type(expression.as_call_expression().expression);
        let symbol = get_first_defined_symbol(state, callee_type);
        if symbol.is_some() && symbol == Some(state.macro_manager.get_symbol_or_throw(symbol_names::RANGE)) {
            return Some(expression);
        }
    }
    None
}

/// `transformForOfRangeMacro`: `for i = start, end, step do`
pub fn transform_for_of_range_macro(state: &mut TransformState<'_>, node: P<Node>, macro_call: P<Node>) -> Vec<Stmt> {
    let for_of = node.as_for_in_or_of_statement();
    let mut result = Vec::new();

    let mut statements = Vec::new();
    let id = transform_for_initializer(state, for_of.initializer, &mut statements);

    let arguments = macro_call.arguments();
    let mut range_prereqs = Prereqs::new();
    let mut range = ensure_transform_order(state, &mut range_prereqs, arguments).into_iter();
    let (start, end, step) =
        (range.next().expect("$range has a start"), range.next().expect("$range has an end"), range.next());
    result.extend(range_prereqs.statements);

    // rbxts-rs: the body sees the range's prerequisites (before the loop), the loop variable, what binds it and the
    // registers the loop holds, for plugins (`live_before_statement`)
    let live = crate::plugins::live::push(state, || LiveFrame::block(&result));
    let inner = crate::plugins::live::push(state, || {
        LiveFrame::looped(&statements, 1, crate::plugins::live::NUMERIC_FOR_HIDDEN)
    });
    statements.extend(transform_body(state, for_of.statement));
    crate::plugins::live::pop(state, inner);
    crate::plugins::live::pop(state, live);

    let step_node = arguments.get(2).map(|&a| skip_downwards(a));
    let step_is_negation = step_node.is_some_and(|s| {
        s.kind() == Kind::PrefixUnaryExpression && s.as_prefix_unary_expression().operator == Kind::MinusToken
    });

    // a numeric for loop throws on a nil step, so dynamic steps fall back to 1
    // literals and numeric negations cannot produce nil
    let step = step.map(|step| {
        if get_literal_number_value(&step).is_some() || step_is_negation {
            step
        } else {
            create::binary(step, BinaryOperator::Or, create::number(1.0))
        }
    });

    result.push(create::numeric_for(id, start, end, step, statements));

    result
}

/// `transformForOfStatement`
pub fn transform_for_of_statement(state: &mut TransformState<'_>, node: P<Node>) -> Vec<Stmt> {
    let for_of = node.as_for_in_or_of_statement();
    if for_of.await_modifier.is_some() {
        state.add_diagnostic(errors::no_await_for_of(node));
    }

    if is_variable_declaration_list(for_of.initializer) {
        let name = first_declaration_name(for_of.initializer);
        if name.kind() == Kind::Identifier {
            validate_identifier(state, name);
        }
    }

    if let Some(range_macro_call) = find_range_macro(state, node) {
        return transform_for_of_range_macro(state, node, range_macro_call);
    }

    let initializer = for_of.initializer;
    let mut prereqs = Prereqs::new();
    let mut expression = transform_expression(state, &mut prereqs, for_of.expression);
    let t = state.get_type(for_of.expression);
    let kind = loop_kind_of(state, t);

    // rbxts-rs: before the body, which reads the names
    if matches!(kind, LoopKind::Map | LoopKind::IterableFunctionLuaTuple) {
        check_in_line_names(state, initializer);
    }

    // rbxts-rs: the body sees the iterable's prerequisites and what the loop emits around it, which is built after the
    // body: foreseen on demand (`live_head`), for plugins (`live_before_statement`)
    let live = crate::plugins::live::push(state, || {
        LiveFrame::with_extra(&prereqs.statements, crate::plugins::live::Extra::ForOf(node))
    });
    // rbxts-rs: before the body, whose `return`s close the iterator
    if kind == LoopKind::Generator && is_left_early(for_of.statement) {
        state.generator_loops.insert(node, temp_id("iterator"));
    }
    let mut statements = transform_body(state, for_of.statement);
    crate::plugins::live::pop(state, live);

    let mut initializers = Vec::new();
    let ids = match kind {
        LoopKind::Array => {
            let value = transform_for_initializer(state, initializer, &mut initializers);
            vec![AnyIdentifier::Temporary(temp_id("")), value]
        }
        LoopKind::Set | LoopKind::IterableFunction => {
            vec![transform_for_initializer(state, initializer, &mut initializers)]
        }
        LoopKind::Map => match try_inline_pattern(state, initializer, &mut initializers) {
            Some(ids) => ids,
            None => bind_tuple(state, initializer, &mut initializers, vec![temp_id("k"), temp_id("v")]),
        },
        LoopKind::String => {
            expression = create::call(globals::string::gmatch(), vec![expression, globals::utf8::charpattern()]);
            vec![transform_for_initializer(state, initializer, &mut initializers)]
        }
        LoopKind::IterableFunctionLuaTuple => match try_inline_pattern(state, initializer, &mut initializers) {
            Some(ids) => ids,
            None => {
                let tuple = if is_variable_declaration_list(initializer) { get_fixed_tuple(state, t) } else { None };
                let Some(tuple) = tuple else {
                    return transform_tuple_while_loop(state, prereqs, initializer, expression, statements);
                };
                bind_tuple(state, initializer, &mut initializers, get_fixed_tuple_ids(tuple))
            }
        },
        LoopKind::Generator => return transform_generator_loop(state, prereqs, node, expression, statements),
        LoopKind::Unsupported => {
            add_unsupported_iteration_diagnostic(state, for_of.expression, t);
            return prereqs.statements;
        }
    };

    prepend_binding_hoists(state, initializer, &mut initializers);
    statements.splice(0..0, initializers);
    prereqs.push(create::for_in(ids, expression, statements));
    prereqs.statements
}

/// rbxts-rs: what the loop around a `for … of` body (`node`, not a `$range` loop) declares and holds, for plugins
/// (`live_before_statement`): the locals live at the body's start besides the iterable's prerequisites (the loop
/// variables, the locals its initializers bind, a `while` loop's iterator local before it), and the registers the
/// loop holds besides them. They are built after the body is lowered, so this foresees them, kind by kind.
///
/// Destructuring is counted as `transform_binding_name` lowers it (with each array pattern's accessor, by the type
/// it destructures). A head that assigns to existing targets (`for ([a = 1, b] of …)`, `for (o[k()] of …)`) counts
/// only its pattern's own temporary: the temporaries of its defaults, nested patterns and target expressions are not
/// counted (`live_before_statement` documents it).
pub(crate) fn live_head(state: &mut TransformState<'_>, node: P<Node>) -> (u32, u32) {
    let for_of = node.as_for_in_or_of_statement();
    let initializer = for_of.initializer;
    let t = state.get_type(for_of.expression);
    let (variables, locals) = match loop_kind_of(state, t) {
        LoopKind::Array => (2, for_initializer_locals(state, initializer)),
        LoopKind::Set | LoopKind::IterableFunction | LoopKind::String => {
            (1, for_initializer_locals(state, initializer))
        }
        LoopKind::Map => match in_line_pattern(initializer) {
            Some(pattern) => (pattern.elements().len() as u32, in_line_pattern_locals(state, pattern)),
            None => (2, value_binding_locals(state, initializer)),
        },
        LoopKind::IterableFunctionLuaTuple => match in_line_pattern(initializer) {
            Some(pattern) => (pattern.elements().len() as u32, in_line_pattern_locals(state, pattern)),
            None => match if is_variable_declaration_list(initializer) { get_fixed_tuple(state, t) } else { None } {
                // `local tuple = { … }`, then what binds it
                Some(tuple) => {
                    let length = tuple.as_tuple_type().element_infos().len() as u32;
                    (length, 1 + for_initializer_locals(state, initializer))
                }
                // `local _iterFunc = iter` before a `while` loop, `local value = { iter() }` in it
                None => return (2 + for_initializer_locals(state, initializer), 0),
            },
        },
        // `local _next = iterator.next` before a `while` loop (after `local _iterator = …` when it is closed), `local
        // _result = _next()` in it, then `local x = _result.value` or the pattern's temporary
        LoopKind::Generator => {
            let iterator = u32::from(is_left_early(for_of.statement));
            return (2 + iterator + value_binding_locals(state, initializer), 0);
        }
        LoopKind::Unsupported => return (0, 0),
    };
    (variables + locals, crate::plugins::live::generic_for_hidden(variables))
}

/// The locals an in-line pattern's elements bind besides the loop variables (`try_inline_pattern`:
/// nested patterns).
fn in_line_pattern_locals(state: &mut TransformState<'_>, pattern: P<Node>) -> u32 {
    if pattern.kind() != Kind::ArrayBindingPattern {
        return 0;
    }
    let mut locals = 0;
    for &element in pattern.elements() {
        if element.kind() == Kind::BindingElement
            && let Some(name) = element.as_binding_element().name()
        {
            locals += binding_name_locals(state, name);
        }
    }
    locals
}

/// The locals `transform_for_initializer` pushes to the loop's initializers.
fn for_initializer_locals(state: &mut TransformState<'_>, initializer: P<Node>) -> u32 {
    if is_variable_declaration_list(initializer) {
        binding_name_locals(state, first_declaration_name(initializer))
    } else {
        0
    }
}

/// The locals binding a loop's value to the initializer (`local left = value`, then what binds `left`): map loops
/// without an in-line pattern and generator loops.
fn value_binding_locals(state: &mut TransformState<'_>, initializer: P<Node>) -> u32 {
    if is_variable_declaration_list(initializer) {
        1 + binding_name_locals(state, first_declaration_name(initializer))
    } else {
        // `transform_for_initializer_expression`: a pattern's `local _binding = value`
        u32::from(matches!(initializer.kind(), Kind::ArrayLiteralExpression | Kind::ObjectLiteralExpression))
    }
}

/// The locals `transform_binding_name` pushes for a binding name: none for an identifier (the loop variable itself),
/// a pattern's destructuring.
fn binding_name_locals(state: &mut TransformState<'_>, name: P<Node>) -> u32 {
    match name.kind() {
        Kind::ArrayBindingPattern => array_pattern_locals(state, name),
        Kind::ObjectBindingPattern => object_pattern_locals(state, name),
        _ => 0,
    }
}

/// The locals `transform_array_binding_pattern` declares: each name's, a nested pattern's temporary, and what the
/// accessor for the destructured type declares (`create_array_binding_accessor`).
fn array_pattern_locals(state: &mut TransformState<'_>, pattern: P<Node>) -> u32 {
    use crate::util::binding::create_array_binding_accessor::has_callable_next;
    #[derive(Clone, Copy, PartialEq)]
    enum Access {
        Array,
        String,
        /// An iterator whose step declares one local (`_value`, `_result`).
        Step,
        Collection {
            map: bool,
        },
        Unsupported,
    }
    let t = state.get_type(pattern);
    // the accessor, and the locals it declares first
    let (access, mut locals) = if is_definitely_type(state, t, &[&is_array_type]) {
        (Access::Array, 0)
    } else if is_definitely_type(state, t, &[&is_string_type]) {
        (Access::String, 1)
    } else if is_definitely_type(state, t, &[&is_set_type]) || is_definitely_type(state, t, &[&is_map_type]) {
        (Access::Collection { map: is_definitely_type(state, t, &[&is_map_type]) }, 1)
    } else if is_definitely_type(state, t, &[&is_shared_table_type]) {
        (Access::Step, 2)
    } else if is_definitely_type(state, t, &[&is_iterable_function_type]) {
        (Access::Step, 0)
    } else if is_definitely_type(state, t, &[&has_callable_next]) {
        (Access::Step, 1)
    } else {
        (Access::Unsupported, 0)
    };
    let elements = pattern.elements();
    let (mut read, mut consumed) = (false, false);
    for (index, &element) in elements.iter().enumerate() {
        let omitted = is_omitted_binding_element(element);
        let spread = !omitted && element.as_binding_element().dot_dot_dot_token().is_some();
        locals += match access {
            Access::Array | Access::Unsupported => 0,
            Access::String => u32::from(spread),
            // `local _rest`, and `local _length` unless it goes inside `if not _done`
            _ if spread => 1 + u32::from(!read),
            Access::Step | Access::Collection { .. } => {
                let step = match access {
                    Access::Collection { map } => u32::from(map && !omitted),
                    _ => 1,
                };
                // the first read declares its step's locals and `_done`; later ones `_value` before `if not _done`
                let value = if read { u32::from(!omitted) } else { step + 1 };
                read = true;
                // a collection's reads before the last record their key in `_consumed`
                let record = matches!(access, Access::Collection { .. }) && index + 1 != elements.len() && !consumed;
                consumed |= record;
                value + u32::from(record)
            }
        };
        if omitted {
            continue;
        }
        let name = element.as_binding_element().name().expect("a binding element has a name");
        // `local name = value`, or `local _binding = value` and the nested pattern
        locals += 1 + binding_name_locals(state, name);
    }
    locals
}

/// The locals `transform_object_binding_pattern` declares: each name's, a computed key's (`object_accessor`), a nested
/// pattern's temporary, and a rest's (`create_object_rest`).
fn object_pattern_locals(state: &mut TransformState<'_>, pattern: P<Node>) -> u32 {
    let key_local = |name: P<Node>| {
        u32::from(
            name.kind() == Kind::ComputedPropertyName && {
                let key = skip_downwards(name.as_computed_property_name().expression);
                !matches!(
                    key.kind(),
                    Kind::StringLiteral
                        | Kind::NumericLiteral
                        | Kind::NoSubstitutionTemplateLiteral
                        | Kind::TrueKeyword
                        | Kind::FalseKeyword
                )
            },
        )
    };
    let (mut locals, mut keys) = (0, 0);
    for &element in pattern.elements() {
        let binding_element = element.as_binding_element();
        let name = binding_element.name().expect("a binding element has a name");
        if binding_element.dot_dot_dot_token().is_some() {
            // `local _rest = {}`, and `local _extracted` for two keys or more
            locals += 1 + u32::from(keys > 1);
        } else {
            locals += key_local(binding_element.property_name().unwrap_or(name));
            keys += 1;
        }
        locals += 1 + binding_name_locals(state, name);
    }
    locals
}
