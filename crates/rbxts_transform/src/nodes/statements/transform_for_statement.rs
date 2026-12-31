//! `nodes/statements/transformForStatement.ts`: `for (init; condition; incrementor)` as a numeric `for` loop when
//! `--optimizedLoops` allows it, otherwise as a `while` loop.

use rbxts_luau::{AssignmentOperator, ElseBody, Expr, Stmt, TemporaryIdentifier, UnaryOperator, create};
use rustc_hash::FxHashSet;
use tsrs_ast::{Kind, Node, NodeFlags, Symbol};
use tsrs_core::P;

use crate::classes::prereqs::{Prereqs, as_any_identifier, temp_id};
use crate::classes::transform_state::TransformState;
use crate::macros::callbacks::runs_at_once;
use crate::nodes::expressions::transform_expression::transform_expression;
use crate::nodes::expressions::transform_identifier::transform_identifier_defined;
use crate::nodes::statements::transform_expression_statement::transform_expression_statement_inner;
use crate::nodes::statements::transform_variable_statement::{is_var_declaration, transform_variable_declaration};
use crate::nodes::transform_statement_list::transform_body;
use crate::plugins::live::LiveFrame;
use crate::shared::diagnostics::errors;
use crate::util::create_hoist_declaration::create_hoist_declaration;
use crate::util::create_truthiness_checks::create_truthiness_checks;
use crate::util::fold::negate;
use crate::util::function_order::declared_names;
use crate::util::get_constant_integer::get_constant_integer;
use crate::util::get_declared_variables::get_declared_variables;
use crate::util::get_literal_number_value::get_literal_number_value;
use crate::util::offset::offset;
use crate::util::symbols::{check_unvalidated_loop_name, get_statements};
use crate::util::traversal::{continues_loop_around, is_ancestor_of, skip_downwards, source_file_of};

/// `ts.FindAllReferences.Core.eachSymbolReferenceInFile(definition, …, searchContainer)`: the references to the
/// definition's symbol inside `container`, besides the definition itself.
///
/// rbxts-rs: through the checker's in-file reference search, as in `checkVariableHoist`.
fn symbol_references_in(state: &mut TransformState<'_>, definition: P<Node>, container: P<Node>) -> Vec<P<Node>> {
    let Some(symbol) = state.checker.get_symbol_at_location_exported(definition) else { return Vec::new() };
    let file = source_file_of(definition);
    state
        .checker
        .get_references_to_symbol_in_file(file, symbol)
        .into_iter()
        .filter(|&token| token != definition && is_ancestor_of(container, token))
        .collect()
}

fn is_function_like(node: P<Node>) -> bool {
    tsrs_ast::is_function_like(Some(node))
}

/// Some code around `node`, up to `container`, runs at another time: a function, or the initializer of an instance
/// property (written into the constructor). Not the callback of a list's method (`callbacks::runs_at_once`).
fn is_captured(state: &mut TransformState<'_>, node: P<Node>, container: P<Node>) -> bool {
    let mut current = Some(node);
    while let Some(code) = current.filter(|&code| code != container) {
        let is_property = code.kind() == Kind::PropertyDeclaration && !tsrs_ast::has_static_modifier(code);
        if is_property || is_function_like(code) && !runs_at_once(state, code) {
            return true;
        }
        current = code.parent();
    }
    false
}

fn symbol_of(state: &mut TransformState<'_>, id: P<Node>) -> P<Symbol> {
    state.checker.get_symbol_at_location_exported(id).expect("a declared variable has a symbol")
}

/// The names of variables that `node` uses. (`this` is `self`, which no variable can be called.)
fn collect_names(node: P<Node>, names: &mut FxHashSet<&'static str>) {
    if node.kind() == Kind::Identifier && tsrs_ast::is_expression_node(node) {
        names.insert(node.text());
    }
    node.for_each_child(&mut |child| {
        collect_names(child, names);
        false
    });
}

fn count_nodes(node: P<Node>) -> usize {
    let mut count = 1;
    node.for_each_child(&mut |child| {
        count += count_nodes(child);
        false
    });
    count
}

fn contains(node: P<Node>, check: &dyn Fn(P<Node>) -> bool) -> bool {
    check(node) || node.for_each_child(&mut |child| contains(child, check))
}

fn count_continues(node: P<Node>) -> usize {
    if !continues_loop_around(node) {
        return 0;
    }
    let mut count = usize::from(node.kind() == Kind::ContinueStatement);
    node.for_each_child(&mut |child| {
        count += count_continues(child);
        false
    });
    count
}

/// The names that the loop's body declares where the body ends or continues the loop: the statements placed there would
/// read them instead of the names around the loop.
fn names_declared_in_body(body: P<Node>) -> FxHashSet<&'static str> {
    fn collect(node: P<Node>, names: &mut FxHashSet<&'static str>) {
        names.extend(declared_names(node).iter().map(|name| name.text()));
        if continues_loop_around(node) {
            node.for_each_child(&mut |child| {
                collect(child, names);
                false
            });
        }
    }
    let mut names = FxHashSet::default();
    for statement in get_statements(body) {
        collect(statement, &mut names);
    }
    names
}

struct LoopVariable {
    id: P<Node>,
    symbol: P<Symbol>,
    /// Carries the value from one iteration to the next, when each iteration has a variable of its own.
    carried_id: TemporaryIdentifier,
    /// The initial value, when the initializer refers to the variable: those references must keep the initial
    /// binding instead of observing later iterations.
    copy_id: Option<TemporaryIdentifier>,
    is_written_in_body: bool,
}

/// How a loop becomes a `while` loop, decided before any of it is transformed.
struct LoopPlan {
    /// The variables that need a fresh local for each iteration: closures keep the value of their iteration.
    ///
    /// rbxts-rs: those that a closure uses and something writes. roblox-ts also copies a variable that the body writes.
    copied: Vec<LoopVariable>,
    /// The incrementor goes to the end of the body and before each `continue`. Otherwise a flag makes the start of
    /// every iteration but the first run it, as in roblox-ts.
    is_incrementor_last: bool,
}

/// rbxts-rs: a loop of roblox-ts tests a flag in every iteration (`if _shouldIncrement then i += 1 else …`). Here the
/// incrementor stands at the end of the body and before each `continue`, unless it would not mean the same there:
/// - it uses a name that the body declares (the loop's own variables get another name instead);
/// - it, or the condition, has a closure over a variable that is copied for each iteration;
///
/// or unless it is long and would be repeated often.
fn plan_loop(state: &mut TransformState<'_>, node: P<Node>) -> LoopPlan {
    let for_statement = node.as_for_statement();
    let (initializer, condition, incrementor, body) =
        (for_statement.initializer, for_statement.condition, for_statement.incrementor, for_statement.statement());

    let declared_in_body = names_declared_in_body(body);
    let mut incrementor_names = FxHashSet::default();
    if let Some(incrementor) = incrementor {
        collect_names(incrementor, &mut incrementor_names);
    }

    let mut copied = Vec::new();
    let mut is_incrementor_last = true;
    let declared = initializer.filter(|i| i.kind() == Kind::VariableDeclarationList).map(get_declared_variables);
    for id in declared.unwrap_or_default() {
        let symbol = symbol_of(state, id);
        let references = symbol_references_in(state, id, node);
        let is_in = |part: Option<P<Node>>, reference| part.is_some_and(|part| is_ancestor_of(part, reference));
        let written: Vec<P<Node>> = references.iter().copied().filter(|&r| tsrs_ast::is_write_access(r)).collect();
        let is_declared_in_body = declared_in_body.contains(id.text());

        if !written.is_empty() && references.iter().any(|&r| is_captured(state, r, node)) {
            let is_written_in_body = written.iter().any(|&r| is_ancestor_of(body, r));
            is_incrementor_last &= !references
                .iter()
                .any(|&r| (is_in(condition, r) || is_in(incrementor, r)) && is_captured(state, r, node));
            let copy_id =
                references.iter().any(|&r| is_in(initializer, r)).then(|| temp_id(format!("{}Copy", id.text())));
            copied.push(LoopVariable { id, symbol, carried_id: temp_id(id.text()), copy_id, is_written_in_body });
        } else if is_declared_in_body && incrementor_names.contains(id.text()) {
            state.symbol_to_id_map.insert(symbol, temp_id(id.text()));
        }
        incrementor_names.remove(id.text());
    }

    is_incrementor_last &= incrementor_names.is_disjoint(&declared_in_body);
    if let Some(incrementor) = incrementor {
        let (size, repeats) = (count_nodes(incrementor), count_continues(body));
        let is_small = size <= 4 || size * repeats <= 40;
        is_incrementor_last &= is_small && (repeats == 0 || !contains(incrementor, &is_function_like));
    }
    LoopPlan { copied, is_incrementor_last }
}

/// `transformLoopVariables`: declares the loop's variables, a temporary for one that is copied for each iteration.
fn transform_loop_variables(
    state: &mut TransformState<'_>,
    node: P<Node>,
    initializer: P<Node>,
    copied: &[LoopVariable],
) -> Vec<Stmt> {
    if is_var_declaration(initializer) {
        state.add_diagnostic(errors::no_var(node));
    }

    for variable in copied {
        let id = variable.copy_id.as_ref().unwrap_or(&variable.carried_id).clone();
        state.symbol_to_id_map.insert(variable.symbol, id);
    }

    let mut statements = Vec::new();
    for &declaration in initializer.as_variable_declaration_list().declarations.nodes() {
        statements.extend(transform_variable_declaration(state, declaration));
    }
    // rbxts-rs: a variable that a function in the initializer uses before it is declared
    if let Some(hoists) = create_hoist_declaration(state, initializer) {
        statements.insert(0, hoists);
    }

    for variable in copied {
        if let Some(copy_id) = &variable.copy_id {
            // local _i = _iCopy
            statements.push(create::local(variable.carried_id.clone(), Some(copy_id.clone().into())));
        }
    }
    statements
}

/// `local i = _i` for the start of the body, which uses the loop's variables under their own names from here on, and
/// `_i = i` for its end.
fn transform_iteration_variables(
    state: &mut TransformState<'_>,
    body: P<Node>,
    copied: &[LoopVariable],
    is_incrementor_last: bool,
) -> (Vec<Stmt>, Vec<Stmt>) {
    let declared_in_body = names_declared_in_body(body);
    let (mut declarations, mut finalizers) = (Vec::new(), Vec::new());
    for variable in copied {
        state.symbol_to_id_map.remove(&variable.symbol);
        let is_copied_back = variable.is_written_in_body || !is_incrementor_last;
        // the body has a variable of the same name, which `_i = i` would read
        if is_copied_back && declared_in_body.contains(variable.id.text()) {
            state.symbol_to_id_map.insert(variable.symbol, temp_id(variable.id.text()));
        }
        let own_id = transform_identifier_defined(state, variable.id);

        // local i = _i
        declarations.push(create::local(as_any_identifier(own_id.clone()), Some(variable.carried_id.clone().into())));
        if is_copied_back {
            // _i = i
            finalizers.push(create::assignment(variable.carried_id.clone().into(), AssignmentOperator::Assign, own_id));
        }
    }
    (declarations, finalizers)
}

/// `transformForStatementFallback`: a `while` loop.
fn transform_for_statement_fallback(state: &mut TransformState<'_>, node: P<Node>) -> Vec<Stmt> {
    let for_statement = node.as_for_statement();
    let (initializer, condition, incrementor, statement) =
        (for_statement.initializer, for_statement.condition, for_statement.incrementor, for_statement.statement());

    let LoopPlan { copied, is_incrementor_last } = plan_loop(state, node);

    let mut result = Vec::new();
    if let Some(initializer) = initializer {
        result.extend(if initializer.kind() == Kind::VariableDeclarationList {
            transform_loop_variables(state, node, initializer, &copied)
        } else {
            transform_expression_statement_inner(state, initializer)
        });
    }

    let mut while_statements = Vec::new();
    let mut incrementor_statements = Vec::new();
    let mut finalizers = Vec::new();
    if is_incrementor_last {
        // the incrementor and the condition use the variable that carries the value
        for variable in &copied {
            state.symbol_to_id_map.insert(variable.symbol, variable.carried_id.clone());
        }
    } else {
        (while_statements, finalizers) = transform_iteration_variables(state, statement, &copied, false);
    }

    if let Some(incrementor) = incrementor {
        incrementor_statements = transform_expression_statement_inner(state, incrementor);
        if !is_incrementor_last {
            let should_increment = temp_id("shouldIncrement");

            // local _shouldIncrement = false
            result.push(create::local(should_increment.clone(), Some(create::bool(false))));

            // if _shouldIncrement then
            // 	[incrementorStatements]
            // else
            // 	_shouldIncrement = true
            // end
            while_statements.push(create::if_stmt(
                Expr::TemporaryIdentifier(should_increment.clone()),
                std::mem::take(&mut incrementor_statements),
                ElseBody::Block(vec![create::assignment(
                    Expr::TemporaryIdentifier(should_increment),
                    AssignmentOperator::Assign,
                    create::bool(true),
                )]),
            ));
        }
    }

    let mut condition_prereqs = Prereqs::new();
    let mut condition_exp = match condition {
        Some(condition) => {
            let expression = transform_expression(state, &mut condition_prereqs, condition);
            create_truthiness_checks(state, &mut condition_prereqs, expression, condition)
        }
        None => create::bool(true),
    };

    while_statements.extend(condition_prereqs.statements);

    if !while_statements.is_empty() {
        if condition.is_some() {
            // if not [conditionExp] then
            //	break
            // end
            while_statements.push(create::if_stmt(
                negate(condition_exp),
                vec![create::break_stmt()],
                ElseBody::default(),
            ));
        }
        condition_exp = create::bool(true);
    }

    if is_incrementor_last {
        let (declarations, copies) = transform_iteration_variables(state, statement, &copied, true);
        while_statements.extend(declarations);
        finalizers = copies;
        finalizers.extend(incrementor_statements);
    }
    state.loop_finalizers.insert(node, finalizers);

    // rbxts-rs: the body sees the initializer's locals (in the `do` block) and the loop's own, for plugins
    // (`live_before_statement`)
    let live = crate::plugins::live::push(state, || LiveFrame::block(&result));
    let inner = crate::plugins::live::push(state, || LiveFrame::block(&while_statements));
    let body_statements = transform_body(state, statement);
    crate::plugins::live::pop(state, inner);
    crate::plugins::live::pop(state, live);

    // comments may follow a `break` or `return`
    let is_final = body_statements.iter().rev().find(|s| !s.is_comment()).is_some_and(Stmt::is_final);
    while_statements.extend(body_statements);
    if let Some(finalizers) = state.loop_finalizers.remove(&node)
        && !is_final
    {
        while_statements.extend(finalizers);
    }

    result.push(create::while_stmt(condition_exp, while_statements));

    if result.len() == 1 { result } else { vec![create::do_stmt(result)] }
}

/// `isLoopVariable`
fn is_loop_variable(state: &mut TransformState<'_>, expression: P<Node>, symbol: P<Symbol>) -> bool {
    let node = skip_downwards(expression);
    node.kind() == Kind::Identifier && state.checker.get_symbol_at_location_exported(node) == Some(symbol)
}

/// `OptimizedStep`
struct OptimizedStep {
    value: f64,
    expression: Option<P<Node>>,
    negate: bool,
}

/// `getOptimizedIncrementorStep`: a constant step of `i++`, `i--`, `i += n`, `i -= n`, `i = i + n`, `i = n + i` or
/// `i = i - n`.
fn get_optimized_incrementor_step(
    state: &mut TransformState<'_>,
    incrementor: P<Node>,
    id_symbol: P<Symbol>,
) -> Option<OptimizedStep> {
    let incrementor = skip_downwards(incrementor);
    if incrementor.kind() == Kind::BinaryExpression
        && is_loop_variable(state, incrementor.as_binary_expression().left, id_symbol)
    {
        let mut update = incrementor;
        let incrementor_operator = incrementor.as_binary_expression().operator_token.kind();
        if incrementor_operator == Kind::EqualsToken {
            let right = skip_downwards(incrementor.as_binary_expression().right());
            if right.kind() != Kind::BinaryExpression {
                return None;
            }
            update = right;
        } else if incrementor_operator != Kind::PlusEqualsToken && incrementor_operator != Kind::MinusEqualsToken {
            return None;
        }

        let update = update.as_binary_expression();
        let operator = update.operator_token.kind();
        let negate = match operator {
            Kind::PlusToken | Kind::PlusEqualsToken => false,
            Kind::MinusToken | Kind::MinusEqualsToken => true,
            _ => return None,
        };

        let expression = if is_loop_variable(state, update.left, id_symbol) {
            update.right()
        } else if operator == Kind::PlusToken && is_loop_variable(state, update.right(), id_symbol) {
            update.left
        } else {
            return None;
        };

        let value = get_constant_integer(state, expression, true)?;
        return Some(OptimizedStep {
            value: if negate { -value } else { value },
            expression: Some(expression),
            negate,
        });
    }

    let (operand, operator) = match incrementor.kind() {
        Kind::PostfixUnaryExpression => {
            let unary = incrementor.as_postfix_unary_expression();
            (unary.operand, unary.operator)
        }
        Kind::PrefixUnaryExpression => {
            let unary = incrementor.as_prefix_unary_expression();
            (unary.operand, unary.operator)
        }
        _ => return None,
    };
    if !is_loop_variable(state, operand, id_symbol) {
        return None;
    }
    match operator {
        Kind::PlusPlusToken => Some(OptimizedStep { value: 1.0, expression: None, negate: false }),
        Kind::MinusMinusToken => Some(OptimizedStep { value: -1.0, expression: None, negate: false }),
        _ => None,
    }
}

/// The bound of `i < n`, `n >= i` and the like.
struct OptimizedCondition {
    bound: P<Node>,
    ascending: bool,
    inclusive: bool,
}

/// `getOptimizedCondition`
fn get_optimized_condition(
    state: &mut TransformState<'_>,
    condition: P<Node>,
    id_symbol: P<Symbol>,
) -> Option<OptimizedCondition> {
    let condition = skip_downwards(condition);
    if condition.kind() != Kind::BinaryExpression {
        return None;
    }
    let binary = condition.as_binary_expression();
    let (is_less, inclusive) = match binary.operator_token.kind() {
        Kind::LessThanToken => (true, false),
        Kind::LessThanEqualsToken => (true, true),
        Kind::GreaterThanToken => (false, false),
        Kind::GreaterThanEqualsToken => (false, true),
        _ => return None,
    };

    if is_loop_variable(state, binary.left, id_symbol) {
        Some(OptimizedCondition { bound: binary.right(), ascending: is_less, inclusive })
    } else if is_loop_variable(state, binary.right(), id_symbol) {
        Some(OptimizedCondition { bound: binary.left, ascending: !is_less, inclusive })
    } else {
        None
    }
}

/// `isMutatedInBody`
fn is_mutated_in_body(state: &mut TransformState<'_>, identifier: P<Node>, body: P<Node>) -> bool {
    symbol_references_in(state, identifier, body).into_iter().any(tsrs_ast::is_write_access)
}

/// `transformForStatementOptimized`: `for i = start, end, step do`, when the loop variable is a `let` with constant
/// integer start, bound and step, and the body never writes it.
fn transform_for_statement_optimized(state: &mut TransformState<'_>, node: P<Node>) -> Option<Vec<Stmt>> {
    let for_statement = node.as_for_statement();
    let (initializer, condition, incrementor, statement) =
        (for_statement.initializer, for_statement.condition, for_statement.incrementor, for_statement.statement());

    let initializer = initializer?;
    if initializer.kind() != Kind::VariableDeclarationList
        || !initializer.flags().intersects(NodeFlags::Let)
        || initializer.as_variable_declaration_list().declarations.nodes().len() != 1
    {
        return None;
    }

    let declaration = initializer.as_variable_declaration_list().declarations.nodes()[0].as_variable_declaration();
    let dec_name = declaration.name;
    let dec_init = declaration.initializer()?;
    if dec_name.kind() != Kind::Identifier {
        return None;
    }

    let id_symbol = symbol_of(state, dec_name);

    get_constant_integer(state, dec_init, false)?;

    // require a nonzero constant step that updates the declared loop variable

    let increment = get_optimized_incrementor_step(state, incrementor?, id_symbol)?;
    if increment.value == 0.0 {
        return None;
    }

    let OptimizedCondition { bound, ascending, inclusive } = get_optimized_condition(state, condition?, id_symbol)?;
    if ascending != (increment.value > 0.0) {
        return None;
    }

    get_constant_integer(state, bound, false)?;

    if is_mutated_in_body(state, dec_name, statement) {
        return None;
    }

    // commit to the optimization and start transforming..

    // rbxts-rs: roblox-ts only checks the name of a loop that it doesn't optimize
    check_unvalidated_loop_name(state, dec_name);
    let id = as_any_identifier(transform_identifier_defined(state, dec_name));

    let mut start_prereqs = Prereqs::new();
    let start = transform_expression(state, &mut start_prereqs, dec_init);
    assert!(start_prereqs.statements.is_empty(), "a constant loop start has no prerequisites");
    let mut end_prereqs = Prereqs::new();
    let mut end = transform_expression(state, &mut end_prereqs, bound);
    assert!(end_prereqs.statements.is_empty(), "a constant loop bound has no prerequisites");

    let mut step = create::number(increment.value);
    if let Some(step_expression) = increment.expression {
        let mut step_prereqs = Prereqs::new();
        let expression = transform_expression(state, &mut step_prereqs, step_expression);
        assert!(step_prereqs.statements.is_empty(), "a constant loop step has no prerequisites");

        // retain references and arithmetic, but keep the existing compact spelling of literal steps
        if get_literal_number_value(&expression).is_none() {
            step = if increment.negate { create::unary(UnaryOperator::Neg, expression) } else { expression };
        }
    }

    // rbxts-rs: the loop variable and the registers the loop holds, for plugins (`live_before_statement`)
    let live =
        crate::plugins::live::push(state, || LiveFrame::looped(&[], 1, crate::plugins::live::NUMERIC_FOR_HIDDEN));
    let statements = transform_body(state, statement);
    crate::plugins::live::pop(state, live);

    if !inclusive {
        end = offset(end, if ascending { -1.0 } else { 1.0 });
    }

    Some(vec![create::numeric_for(id, start, end, Some(step), statements)])
}

/// `transformForStatement`
pub fn transform_for_statement(state: &mut TransformState<'_>, node: P<Node>) -> Vec<Stmt> {
    if state.services.data.options.optimized_loops
        && let Some(optimized) = transform_for_statement_optimized(state, node)
    {
        return optimized;
    }
    transform_for_statement_fallback(state, node)
}
