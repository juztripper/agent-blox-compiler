//! `nodes/statements/transformFunctionDeclaration.ts`

use std::sync::Arc;

use rbxts_luau::{Expr, FunctionExpression, Stmt, create};
use tsrs_ast::{ModifierFlags, Node};
use tsrs_core::P;

use crate::classes::transform_state::TransformState;
use crate::nodes::expressions::transform_identifier::transform_identifier_defined;
use crate::nodes::transform_parameters::{TransformedParameters, transform_parameters};
use crate::nodes::transform_statement_list::transform_statement_list;
use crate::shared::diagnostics::errors;
use crate::util::async_functions::declare_async_function;
use crate::util::evaluation::effects::get_function_effects;
use crate::util::forward_rest::forward_rest;
use crate::util::traversal::has_syntactic_modifier;
use crate::util::wrap_statements_as_generator::transform_generator_body;

/// `transformFunctionDeclaration`: `local function name(...) … end` (or an assignment when hoisted).
pub fn transform_function_declaration(state: &mut TransformState<'_>, node: P<Node>) -> Vec<Stmt> {
    let Some(body) = node.body() else { return Vec::new() };

    let is_export_default = has_syntactic_modifier(node, ModifierFlags::ExportDefault);
    let name_node = node.name();
    assert!(name_node.is_some() || is_export_default, "a function declaration has a name");

    let name: Expr = match name_node {
        Some(name) => transform_identifier_defined(state, name),
        None => create::id("default"),
    };

    let TransformedParameters { parameters, mut statements, has_dot_dot_dot } = transform_parameters(state, node);
    let is_async = has_syntactic_modifier(node, ModifierFlags::Async);
    let is_generator = node.body_data().is_some_and(|b| b.asterisk_token.is_some());
    let live = crate::plugins::live::push_function(state, parameters.len(), &statements);
    let lower = |state: &mut TransformState<'_>| transform_statement_list(state, Some(body), body.statements());
    statements.extend(if is_generator { transform_generator_body(state, node, lower) } else { lower(state) });
    if has_dot_dot_dot {
        forward_rest(&mut statements);
    }
    crate::plugins::live::pop(state, live);

    let mut localize = is_export_default;
    let symbol = name_node.map(|n| state.checker.get_symbol_at_location_exported(n).expect("a function has a symbol"));
    if let Some(symbol) = symbol {
        localize = state.is_hoisted.get(&symbol) != Some(&true);
    }

    if let Some(symbol) = symbol
        && !is_async
        && !is_generator
    {
        let effects = get_function_effects(&parameters, &statements);
        state.multi_transform_state.function_effects.insert(symbol, Arc::new(effects));
    }

    if is_generator && is_async {
        state.add_diagnostic(errors::no_async_generator_functions(node));
    }

    // (a generator's code is in the function that it makes)
    let native = !is_generator && state.native_functions.contains(&node);
    let function = FunctionExpression { native, parameters, has_dot_dot_dot, statements, facts: Default::default() };
    if is_async {
        let callee = state.ts(node, "async");
        let value = create::call(callee, vec![Expr::Function(Box::new(function))]);
        declare_async_function(name, value, localize, false).expect("it is an async function").into()
    } else {
        vec![create::named_function(localize, name, function)]
    }
}
