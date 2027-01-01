//! rbxts-rs: list methods whose callback may add values to the list. JavaScript visits none of them, while a Luau loop
//! over the list does, which may never end. Such a loop leaves out what stands behind the last value of its start.
//!
//! What a callback calls can do anything, so the loop only does without the check where that is certain: nothing else
//! has the list, or everything that the callback does is known (`Reach`).

use std::rc::Rc;

use rbxts_luau::{AnyIdentifier, BinaryOperator, ElseBody, ForStatement, Stmt, create, globals};
use rustc_hash::{FxHashMap, FxHashSet};
use tsrs_ast::{Kind, ModifierFlags, Node, NodeFlags, Symbol};
use tsrs_checker::SignatureKind;
use tsrs_core::P;

use super::callbacks::{LOOPS, REDUCE, goes_on_later, runs_at_once};
use crate::classes::prereqs::temp_id;
use crate::classes::transform_state::TransformState;
use crate::util::evaluation::builtins::{PURE_DATATYPES, is_builtin_library, is_stable_builtin_member};
use crate::util::traversal::{
    get_ancestor, has_syntactic_modifier, is_function_like, references_in, skip_downwards, skip_upwards, source_file_of,
};
use crate::util::types::{
    get_first_construct_symbol, get_first_defined_symbol, has_type, is_array_type, is_generator_type,
    is_in_rbxts_types, is_iterable_function_lua_tuple_type, is_iterable_function_type, is_iterable_type,
    is_possibly_type, is_roblox_userdata_type,
};

/// What a function of this file does when it is called.
pub struct Reach {
    /// It may add values to a list that others have, or calls something that isn't known.
    adds: bool,
    /// The functions of this file that it calls.
    calls: Vec<P<Node>>,
}

/// A use of a local variable that holds a list.
pub struct ListUse {
    reference: P<Node>,
    /// Nothing else has the list because of it.
    stays: bool,
    /// It is in a function declaration, which can be called above it.
    is_hoisted: bool,
    /// It may add a value.
    grows: bool,
}

/// Global functions of Roblox and Luau that call nothing and change no list.
const QUIET_GLOBALS: &[&str] = &[
    "elapsedTime",
    "error",
    "getmetatable",
    "ipairs",
    "next",
    "pairs",
    "print",
    "rawequal",
    "rawget",
    "rawlen",
    "select",
    "tick",
    "time",
    "tonumber",
    "tostring",
    "type",
    "typeof",
    "unpack",
    "warn",
];

const QUIET_TABLE: &[&str] = &["clone", "concat", "create", "find", "freeze", "isfrozen", "maxn", "pack", "unpack"];

/// Methods of instances that only ask.
const QUIET_METHODS: &[&str] = &[
    "FindFirstAncestor",
    "FindFirstAncestorOfClass",
    "FindFirstAncestorWhichIsA",
    "FindFirstChild",
    "FindFirstChildOfClass",
    "FindFirstChildWhichIsA",
    "FindFirstDescendant",
    "GetAttribute",
    "GetAttributes",
    "GetChildren",
    "GetDescendants",
    "GetFullName",
    "GetPivot",
    "GetPlayerByUserId",
    "GetPlayerFromCharacter",
    "GetPlayers",
    "GetService",
    "GetTagged",
    "GetTags",
    "HasTag",
    "IsA",
    "IsAncestorOf",
    "IsDescendantOf",
];

/// The name of the macro that expands the call or `new` expression `node`.
fn macro_name(state: &mut TransformState<'_>, node: P<Node>) -> Option<&'static str> {
    let callee = node.expression()?;
    if node.kind() == Kind::NewExpression {
        let symbol = get_first_construct_symbol(state, callee)?;
        return state.macro_manager.get_constructor_macro(symbol).map(|_| "new");
    }
    if matches!(callee.kind(), Kind::SuperKeyword | Kind::ImportKeyword) {
        return None;
    }
    let t = state.get_type(callee);
    let t = state.checker.get_non_optional_type(t);
    let symbol = get_first_defined_symbol(state, t)?;
    if let Some(found) = state.macro_manager.get_property_call_macro(state.checker, symbol) {
        return Some(found.name);
    }
    state.macro_manager.get_call_macro(state.checker, symbol).map(|found| found.name)
}

/// The macro calls its callback before it is done.
fn calls_callback(name: &str) -> bool {
    LOOPS.contains(&name) || matches!(name, REDUCE | "Array.sort")
}

/// `node` makes a list that nothing else has yet.
fn is_new_list(state: &mut TransformState<'_>, node: P<Node>) -> bool {
    let node = skip_downwards(node);
    match node.kind() {
        Kind::ArrayLiteralExpression => true,
        Kind::NewExpression => macro_name(state, node).is_some(),
        Kind::CallExpression => match macro_name(state, node) {
            Some("Array.sort") => {
                let callee = skip_downwards(node.expression().expect("a call has a callee"));
                callee.expression().is_some_and(|list| is_new_list(state, list))
            }
            Some(name) => matches!(
                name,
                "ReadonlyArray.map"
                    | "ReadonlyArray.filter"
                    | "ReadonlyArray.mapFiltered"
                    | "ReadonlyArray.filterUndefined"
                    | "String.split"
            ),
            // what an instance returns is a copy (`players.GetPlayers()`)
            None => {
                let callee = skip_downwards(node.expression().expect("a call has a callee"));
                callee.kind() == Kind::PropertyAccessExpression
                    && !is_builtin_library(state, callee.as_property_access_expression().expression)
                    && is_stable_builtin_member(state, callee)
            }
        },
        _ => false,
    }
}

/// The function of this file that a call of `callee` always calls: a function declaration, a constant, or a private
/// method, which no other class can replace, also one that is written as a property and never gets another value.
fn function_named(state: &mut TransformState<'_>, callee: P<Node>) -> Option<P<Node>> {
    let callee = skip_downwards(callee);
    let name = match callee.kind() {
        Kind::Identifier => callee,
        Kind::PropertyAccessExpression => callee.as_property_access_expression().name,
        _ => return None,
    };
    let is_plain = callee.kind() == Kind::Identifier;
    let declarations = state.checker.get_symbol_at_location_exported(name)?.declarations();
    declarations.iter().find_map(|&declaration| {
        let function = match declaration.kind() {
            Kind::FunctionDeclaration if is_plain => declaration,
            Kind::MethodDeclaration
                if has_syntactic_modifier(declaration, ModifierFlags::Private)
                    && !has_syntactic_modifier(declaration, ModifierFlags::Decorator) =>
            {
                declaration
            }
            Kind::VariableDeclaration if is_plain && is_constant(declaration) => {
                skip_downwards(declaration.initializer()?)
            }
            Kind::PropertyDeclaration
                if has_syntactic_modifier(declaration, ModifierFlags::Private)
                    && !has_syntactic_modifier(declaration, ModifierFlags::Decorator) =>
            {
                let function = skip_downwards(declaration.initializer()?);
                let is_function = matches!(function.kind(), Kind::ArrowFunction | Kind::FunctionExpression);
                let file = state.source_file.as_node();
                let assigned = state.assigned_properties.get_or_insert_with(|| assigned_properties(file));
                if !is_function || assigned.contains(name.text()) {
                    return None;
                }
                function
            }
            _ => return None,
        };
        (is_function_like(function) && function.body().is_some() && source_file_of(function) == state.source_file)
            .then_some(function)
    })
}

fn is_constant(declaration: P<Node>) -> bool {
    declaration.parent().is_some_and(|list| list.flags().intersects(NodeFlags::Const))
}

/// The list that `node` may add a value to: `list.push(…)`, `list.unshift(…)`, `list.insert(…)`, `list.move(…)` or `list[index] = …`,
/// and the index.
fn grown_list(node: P<Node>) -> Option<(P<Node>, Option<P<Node>>)> {
    match node.kind() {
        Kind::CallExpression => {
            let callee = skip_downwards(node.expression().expect("a call has a callee"));
            (callee.kind() == Kind::PropertyAccessExpression)
                .then(|| callee.as_property_access_expression())
                .filter(|callee| matches!(callee.name.text(), "push" | "unshift" | "insert" | "move"))
                .map(|callee| (callee.expression, None))
        }
        Kind::BinaryExpression => {
            let assignment = node.as_binary_expression();
            let target = skip_downwards(assignment.left());
            (tsrs_ast::is_assignment_operator(assignment.operator_token.kind())
                && target.kind() == Kind::ElementAccessExpression)
                .then(|| target.as_element_access_expression())
                .map(|target| (target.expression, Some(target.argument_expression)))
        }
        _ => None,
    }
}

fn is_assigned(reference: P<Node>) -> bool {
    let target = skip_upwards(reference);
    target.parent().is_some_and(|parent| match parent.kind() {
        Kind::BinaryExpression => {
            let binary = parent.as_binary_expression();
            tsrs_ast::is_assignment_operator(binary.operator_token.kind()) && binary.left() == target
        }
        Kind::PrefixUnaryExpression | Kind::PostfixUnaryExpression => true,
        Kind::ArrayLiteralExpression | Kind::PropertyAssignment | Kind::ShorthandPropertyAssignment => true,
        _ => false,
    })
}

/// The names of the properties that get a value somewhere in the file, besides where they are declared.
fn assigned_properties(file: P<Node>) -> FxHashSet<&'static str> {
    fn visit(node: P<Node>, names: &mut FxHashSet<&'static str>) {
        let name = match node.kind() {
            Kind::PropertyAccessExpression => Some(node.as_property_access_expression().name),
            Kind::ElementAccessExpression => {
                let key = skip_downwards(node.as_element_access_expression().argument_expression);
                Some(key).filter(|&key| tsrs_ast::is_string_literal_like(key))
            }
            _ => None,
        };
        if let Some(name) = name
            && tsrs_ast::is_assignment_target(skip_upwards(node))
        {
            names.insert(name.text());
        }
        node.for_each_child(&mut |child| {
            visit(child, names);
            false
        });
    }
    let mut names = FxHashSet::default();
    visit(file, &mut names);
    names
}

/// Takes only the item and its index, not the list, which comes last.
fn takes_no_list(function: P<Node>, method: &str) -> bool {
    let parameters = function.parameters();
    parameters.len() < (if method == REDUCE { 4 } else { 3 })
        && parameters.iter().all(|p| p.as_parameter_declaration().dot_dot_dot_token().is_none())
}

/// `reference` only uses the list in its place: nothing else has it afterwards.
fn keeps_to_itself(state: &mut TransformState<'_>, reference: P<Node>) -> bool {
    let list = skip_upwards(reference);
    let Some(parent) = list.parent() else { return false };
    match parent.kind() {
        Kind::ElementAccessExpression => parent.expression() == Some(list),
        Kind::ForOfStatement => parent.expression() == Some(list),
        Kind::SpreadElement => true,
        Kind::PropertyAccessExpression => {
            let callee = skip_upwards(parent);
            let Some(call) = callee.parent().filter(|call| call.kind() == Kind::CallExpression) else { return false };
            if call.expression() != Some(callee) {
                return false;
            }
            let Some(name) = macro_name(state, call) else { return false };
            if name == "Array.sort" {
                return skip_upwards(call).parent().is_some_and(|p| p.kind() == Kind::ExpressionStatement);
            }
            if !name.starts_with("ReadonlyArray.") && !name.starts_with("Array.") && !name.starts_with("ArrayLike.") {
                return false;
            }
            !(LOOPS.contains(&name) || name == REDUCE)
                || call.arguments().first().is_some_and(|&callback| {
                    let callback = skip_downwards(callback);
                    match callback.kind() {
                        Kind::ArrowFunction | Kind::FunctionExpression => takes_no_list(callback, name),
                        _ => function_named(state, callback).is_some_and(|function| takes_no_list(function, name)),
                    }
                })
        }
        _ => false,
    }
}

/// The uses of the local variable `name`, and the block that it is for, if no one else had its list before `node` was done.
/// The variable is made with a list of its own and never gets another.
fn uses_of_own_list(
    state: &mut TransformState<'_>,
    name: P<Node>,
    node: P<Node>,
) -> Option<(P<Node>, Rc<Vec<ListUse>>)> {
    if name.kind() != Kind::Identifier {
        return None;
    }
    let symbol = state.checker.get_symbol_at_location_exported(name)?;
    let [declaration] = *symbol.declarations() else { return None };
    if declaration.kind() != Kind::VariableDeclaration || declaration.name()?.kind() != Kind::Identifier {
        return None;
    }
    let value = declaration.initializer()?;
    let statement = declaration.parent()?.parent()?;
    if statement.kind() != Kind::VariableStatement
        || has_syntactic_modifier(statement, ModifierFlags::Export | ModifierFlags::Ambient)
        || !is_new_list(state, value)
    {
        return None;
    }
    let scope = statement.parent()?;
    // (not in a `case`, whose variables the others see too)
    if !matches!(scope.kind(), Kind::Block | Kind::SourceFile | Kind::ModuleBlock) {
        return None;
    }
    // what comes after this can't have happened when `node` runs, unless something around it runs again
    let mut done = Some(node.end());
    let mut around = node.parent();
    while let Some(outer) = around.filter(|&outer| outer != scope) {
        if tsrs_ast::is_iteration_statement(outer, false) || runs_at_once(state, outer) {
            done = done.map(|_| outer.end());
        } else if is_function_like(outer) || tsrs_ast::is_class_like(outer) {
            done = None;
        }
        around = outer.parent();
    }
    around?;
    let uses = list_uses(state, symbol, scope);
    uses.iter()
        .all(|a| a.stays || !a.is_hoisted && done.is_some_and(|done| a.reference.pos() >= done))
        .then_some((scope, uses))
}

fn list_uses(state: &mut TransformState<'_>, symbol: P<Symbol>, scope: P<Node>) -> Rc<Vec<ListUse>> {
    if let Some(uses) = state.list_uses.get(&symbol) {
        return Rc::clone(uses);
    }
    let uses = references_in(state, symbol, scope).into_iter().map(|reference| ListUse {
        reference,
        stays: symbol.value_declaration().and_then(|declaration| declaration.name()) == Some(reference)
            || keeps_to_itself(state, reference),
        is_hoisted: get_ancestor(reference, |a| a == scope || a.kind() == Kind::FunctionDeclaration) != Some(scope),
        grows: get_ancestor(reference, |a| grown_list(a).is_some())
            .and_then(grown_list)
            .is_some_and(|(grown, _)| skip_downwards(grown) == reference),
    });
    let uses = Rc::new(uses.collect::<Vec<_>>());
    state.list_uses.insert(symbol, Rc::clone(&uses));
    uses
}

/// What `node`, a part of a function, does when it runs. `index` is the parameter of a callback that has the index of its
/// item.
fn look_at(state: &mut TransformState<'_>, node: P<Node>, index: Option<P<Symbol>>, reach: &mut Reach) {
    if reach.adds {
        return;
    }
    match node.kind() {
        // runs when it is called
        _ if is_function_like(node) => return,
        Kind::ClassDeclaration
        | Kind::ClassExpression
        | Kind::AwaitExpression
        | Kind::YieldExpression
        | Kind::TaggedTemplateExpression => reach.adds = true,
        Kind::JsxElement | Kind::JsxSelfClosingElement | Kind::JsxFragment => {
            reach.adds |= !is_react_element(state, node);
        }
        Kind::ForOfStatement | Kind::SpreadElement => {
            let values = node.expression().expect("it goes over something");
            let t = state.get_type(values);
            reach.adds |= runs_iterator(state, t);
        }
        Kind::ArrayBindingPattern => {
            let t = state.checker.get_type_at_location(node);
            reach.adds |= runs_iterator(state, t);
        }
        Kind::BinaryExpression => {
            let assignment = node.as_binary_expression();
            if tsrs_ast::is_assignment_operator(assignment.operator_token.kind()) {
                look_at_target(state, node, assignment.left(), index, reach);
            }
        }
        Kind::PrefixUnaryExpression => {
            look_at_property(state, node.as_prefix_unary_expression().operand, reach);
        }
        Kind::PostfixUnaryExpression => {
            look_at_property(state, node.as_postfix_unary_expression().operand, reach);
        }
        Kind::NewExpression => {
            let callee = skip_downwards(node.expression().expect("a class"));
            reach.adds |= macro_name(state, node).is_none() && !is_datatype(state, callee);
        }
        Kind::CallExpression => look_at_call(state, node, reach),
        _ => {}
    }
    node.for_each_child(&mut |child| {
        look_at(state, child, index, reach);
        reach.adds
    });
}

/// A generator, or another function that gives the values one by one.
fn runs_iterator(state: &mut TransformState<'_>, t: P<tsrs_checker::Type>) -> bool {
    is_possibly_type(
        state,
        t,
        &[&is_generator_type, &is_iterable_type, &is_iterable_function_type, &is_iterable_function_lua_tuple_type],
    )
}

fn look_at_target(
    state: &mut TransformState<'_>,
    node: P<Node>,
    target: P<Node>,
    index: Option<P<Symbol>>,
    reach: &mut Reach,
) {
    let target = skip_downwards(target);
    match target.kind() {
        Kind::ArrayLiteralExpression | Kind::ObjectLiteralExpression => reach.adds = true,
        Kind::ElementAccessExpression => {
            let (list, at) = grown_list(node).expect("an assignment to an element");
            // `list[i] = …` with the index of the item
            let at = skip_downwards(at.expect("an element has an index"));
            let is_item = index.is_some()
                && at.kind() == Kind::Identifier
                && state.checker.get_symbol_at_location_exported(at) == index;
            let t = state.get_type(list);
            if !is_item && is_possibly_type(state, t, &[&is_array_type]) {
                look_at_growth(state, node, list, reach);
            }
            look_at_property(state, target, reach);
        }
        _ => look_at_property(state, target, reach),
    }
}

/// `part.Name = …` runs the listeners of the change.
fn look_at_property(state: &mut TransformState<'_>, target: P<Node>, reach: &mut Reach) {
    let target = skip_downwards(target);
    if tsrs_ast::is_access_expression(target) {
        let t = state.get_type(target.expression().expect("an access has a receiver"));
        reach.adds |= has_type(state, t, is_roblox_userdata_type);
    }
}

fn look_at_growth(state: &mut TransformState<'_>, node: P<Node>, list: P<Node>, reach: &mut Reach) {
    let list = skip_downwards(list);
    reach.adds |= !is_new_list(state, list) && uses_of_own_list(state, list, node).is_none();
}

/// The global of `@rbxts/types`, not something else with its name.
fn is_global(state: &mut TransformState<'_>, name: P<Node>) -> bool {
    name.kind() == Kind::Identifier
        && state.checker.get_symbol_at_location_exported(name).is_some_and(|symbol| {
            let declarations = symbol.declarations();
            !declarations.is_empty() && declarations.iter().all(|&d| is_in_rbxts_types(state, d))
        })
}

fn is_datatype(state: &mut TransformState<'_>, name: P<Node>) -> bool {
    name.kind() == Kind::Identifier
        && (PURE_DATATYPES.contains(&name.text()) || matches!(name.text(), "Random" | "DateTime"))
        && is_global(state, name)
}

fn look_at_call(state: &mut TransformState<'_>, call: P<Node>, reach: &mut Reach) {
    let callee = skip_downwards(call.expression().expect("a call has a callee"));
    let arguments = call.arguments();
    if let Some(name) = macro_name(state, call) {
        match name {
            "Array.push" | "Array.unshift" | "Array.insert" => {
                let list = callee.expression().expect("a method has a receiver");
                look_at_growth(state, call, list, reach);
            }
            // the last can move into another list, and handlers of a settled promise run at once
            "ReadonlyArray.move" | "Promise.then" => reach.adds = true,
            "String.gsub" => reach.adds |= arguments.iter().any(|&argument| is_callable(state, argument)),
            name if calls_callback(name) => {
                if let Some(&callback) = arguments.first() {
                    look_at_function(state, callback, reach);
                }
            }
            _ => {}
        }
        return;
    }
    if let Some(function) = function_named(state, callee) {
        reach.calls.push(function);
        return;
    }
    let is_quiet = match callee.kind() {
        Kind::Identifier => QUIET_GLOBALS.contains(&callee.text()) && is_global(state, callee),
        Kind::PropertyAccessExpression => {
            let access = callee.as_property_access_expression();
            let (receiver, name) = (skip_downwards(access.expression), access.name.text());
            if is_builtin_library(state, receiver) {
                match receiver.text() {
                    "math" | "bit32" | "utf8" | "buffer" | "os" | "debug" => true,
                    "string" => !arguments.iter().any(|&argument| is_callable(state, argument)),
                    "table" => QUIET_TABLE.contains(&name),
                    _ => false,
                }
            } else {
                is_datatype(state, receiver)
                    || is_react(state, access.name)
                    || is_stable_builtin_member(state, callee)
                        && (QUIET_METHODS.contains(&name) || {
                            let t = state.get_type(receiver);
                            t.symbol().is_some_and(|symbol| {
                                PURE_DATATYPES.contains(&symbol.name())
                                    || matches!(symbol.name(), "Random" | "DateTime")
                            })
                        })
            }
        }
        _ => false,
    };
    reach.adds |= !is_quiet;
}

fn is_callable(state: &mut TransformState<'_>, node: P<Node>) -> bool {
    let t = state.get_type(node);
    has_type(state, t, |state, t| {
        t.flags().intersects(tsrs_checker::TypeFlags::AnyOrUnknown)
            || !state.checker.get_signatures_of_type_exported(t, SignatureKind::Call).is_empty()
    })
}

/// `name` is `createElement` of React or Roact, which only describes an element.
fn is_react(state: &mut TransformState<'_>, name: P<Node>) -> bool {
    name.text() == "createElement"
        && state.checker.get_symbol_at_location_exported(name).is_some_and(is_declared_by_react)
}

fn is_declared_by_react(symbol: P<Symbol>) -> bool {
    let declarations = symbol.declarations();
    !declarations.is_empty()
        && declarations.iter().all(|&declaration| {
            let file = source_file_of(declaration).get().file_name();
            ["/node_modules/@rbxts/react/", "/node_modules/@rbxts/roact/"].iter().any(|folder| file.contains(folder))
        })
}

fn is_react_element(state: &mut TransformState<'_>, node: P<Node>) -> bool {
    let Some(entity) = state.resolver.get_jsx_factory_entity(state.checker, node) else { return false };
    if entity.kind() != Kind::QualifiedName {
        return false;
    }
    let entity = entity.as_qualified_name();
    if entity.left.kind() != Kind::Identifier || entity.right.text() != "createElement" {
        return false;
    }
    let namespace = state.checker.resolve_name_exported(entity.left.text(), node, tsrs_ast::SymbolFlags::Value, false);
    namespace.is_some_and(|namespace| {
        let namespace = state.checker.skip_alias(namespace);
        let t = state.checker.get_type_of_symbol_exported(namespace);
        state.checker.get_property_of_type_exported(t, "createElement").is_some_and(is_declared_by_react)
    })
}

/// A call of `callback`, written there or named, does what the function does.
fn look_at_function(state: &mut TransformState<'_>, callback: P<Node>, reach: &mut Reach) {
    let callback = skip_downwards(callback);
    if !matches!(callback.kind(), Kind::ArrowFunction | Kind::FunctionExpression) {
        match function_named(state, callback) {
            Some(function) => reach.calls.push(function),
            None => reach.adds = true,
        }
    } else {
        look_into(state, callback, None, reach);
    }
}

fn look_into(state: &mut TransformState<'_>, function: P<Node>, index: Option<P<Symbol>>, reach: &mut Reach) {
    reach.adds |= goes_on_later(function);
    for &parameter in function.parameters() {
        look_at(state, parameter, None, reach);
    }
    if let Some(body) = function.body() {
        look_at(state, body, index, reach);
    }
}

/// A call of one of `functions` may add a value to a list that others have.
fn any_adds(state: &mut TransformState<'_>, functions: Vec<P<Node>>) -> bool {
    // with the function that calls it
    let mut left: Vec<_> = functions.into_iter().map(|function| (function, None)).collect();
    let mut callers = FxHashMap::default();
    while let Some((function, caller)) = left.pop() {
        if callers.contains_key(&function) {
            continue;
        }
        callers.insert(function, caller);
        let reach = match state.reach_by_function.get(&function) {
            Some(reach) => Rc::clone(reach),
            None => {
                let mut reach = Reach { adds: false, calls: Vec::new() };
                look_into(state, function, None, &mut reach);
                Rc::new(reach)
            }
        };
        if reach.adds {
            // and so does everything that led here
            let adds = Rc::new(Reach { adds: true, calls: Vec::new() });
            let mut caller = Some(function);
            while let Some(function) = caller {
                state.reach_by_function.insert(function, Rc::clone(&adds));
                caller = callers[&function];
            }
            return true;
        }
        left.extend(reach.calls.iter().map(|&called| (called, Some(function))));
        state.reach_by_function.insert(function, reach);
    }
    // everything that these call is known now
    let nothing = Rc::new(Reach { adds: false, calls: Vec::new() });
    for function in callers.into_keys() {
        state.reach_by_function.insert(function, Rc::clone(&nothing));
    }
    false
}

/// Whether the callback of the call `node` to `method` may add values to the list that the method goes over.
pub fn may_grow(state: &mut TransformState<'_>, method: &str, node: P<Node>) -> bool {
    let (Some(&callback), Some(callee)) = (node.arguments().first(), node.expression()) else { return false };
    let callee = skip_downwards(callee);
    if !LOOPS.contains(&method) || !method.starts_with("ReadonlyArray.") || !tsrs_ast::is_access_expression(callee) {
        return false;
    }
    let list = skip_downwards(callee.expression().expect("an access has a receiver"));
    let callback = skip_downwards(callback);
    let is_literal = matches!(callback.kind(), Kind::ArrowFunction | Kind::FunctionExpression);
    let function = if is_literal { Some(callback) } else { function_named(state, callback) };
    let Some(function) = function else { return true };
    if takes_no_list(function, method) && is_new_list(state, list) {
        return false;
    }
    if takes_no_list(function, method)
        && let Some((scope, uses)) = uses_of_own_list(state, list, node)
    {
        // it grows in this callback, or in a function that somebody may call meanwhile
        return uses.iter().filter(|a| a.grows).any(|a| {
            let mut around = a.reference.parent();
            while let Some(outer) = around.filter(|&outer| outer != scope) {
                if is_function_like(outer) && (outer == callback || !runs_at_once(state, outer))
                    || tsrs_ast::is_class_like(outer)
                {
                    return true;
                }
                around = outer.parent();
            }
            false
        });
    }
    let mut reach = Reach { adds: false, calls: Vec::new() };
    let index = function.parameters().get(1).and_then(|parameter| parameter.name());
    let index = index.filter(|name| name.kind() == Kind::Identifier);
    let index = index.and_then(|name| state.checker.get_symbol_at_location_exported(name));
    let index = index.filter(|&index| !references_in(state, index, function).into_iter().any(is_assigned));
    look_into(state, function, index, &mut reach);
    reach.adds || any_adds(state, reach.calls)
}

/// Makes the loop of a method over a list leave out what stands behind the last value that was there when it started: that
/// was added. Returns the statement before the loop that remembers this place.
///
/// The length would be cheaper by a few percent of an empty callback. But `#list` of a list with gaps can be at any of
/// them, and such a list isn't visited in order, so the loop goes on behind a new value.
///
/// A list with a metatable can have its values elsewhere, as the draft of an immutable state does (`__iter`). `table.maxn`
/// finds none of them, and nobody can say where they end, so that loop visits everything.
pub fn skip_new(the_loop: &mut ForStatement) -> Stmt {
    let list = || vec![the_loop.expression.clone()];
    let is_plain = create::binary(create::call(globals::getmetatable(), list()), BinaryOperator::Eq, create::nil());
    let length =
        create::if_expr(is_plain, create::call(globals::table::maxn(), list()), create::number(f64::INFINITY));
    let last = temp_id("last");
    let Some(AnyIdentifier::Temporary(key)) = the_loop.ids.first() else { panic!("a loop over a list has a key") };
    let is_new = create::binary(key.clone().into(), BinaryOperator::Gt, last.clone().into());
    the_loop.statements.insert(0, create::if_stmt(is_new, vec![create::continue_stmt()], ElseBody::default()));
    create::local(last, Some(length))
}
