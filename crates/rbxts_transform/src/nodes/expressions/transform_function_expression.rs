//! `nodes/expressions/transformFunctionExpression.ts`

use std::sync::Arc;

use rbxts_luau::{Expr, create};
use tsrs_ast::{Kind, ModifierFlags, Node};
use tsrs_checker::{ContextFlags, SignatureKind, TypeFlags};
use tsrs_core::P;

use crate::classes::transform_state::TransformState;
use crate::nodes::statements::transform_expression_statement::transform_expression_statement_inner;
use crate::nodes::statements::transform_return_statement::transform_return_statement_inner;
use crate::nodes::transform_parameters::{TransformedParameters, transform_parameters};
use crate::nodes::transform_statement_list::transform_statement_list;
use crate::shared::diagnostics::errors;
use crate::util::evaluation::effects::get_function_effects;
use crate::util::evaluation::facts::set_call_effects;
use crate::util::forward_rest::forward_rest;
use crate::util::traversal::{has_syntactic_modifier, skip_downwards};
use crate::util::wrap_statements_as_generator::transform_generator_body;

/// rbxts-rs: `onClick={() => void buy()}`: whoever takes the function expects nothing from it.
fn returns_to_nobody(state: &mut TransformState<'_>, node: P<Node>, body: P<Node>) -> bool {
    if skip_downwards(body).kind() != Kind::VoidExpression || has_syntactic_modifier(node, ModifierFlags::Async) {
        return false;
    }
    let Some(t) = state.checker.get_contextual_type_exported(node, ContextFlags::None) else { return false };
    let t = state.checker.get_non_nullable_type(t);
    let signatures = state.checker.get_signatures_of_type_exported(t, SignatureKind::Call).to_vec();
    !signatures.is_empty()
        && signatures.into_iter().all(|signature| {
            state.checker.get_return_type_of_signature_exported(signature).flags().intersects(TypeFlags::Void)
        })
}

/// `transformFunctionExpression`: function expressions and arrow functions.
pub fn transform_function_expression(state: &mut TransformState<'_>, node: P<Node>) -> Expr {
    if let Some(name) = node.name() {
        state.add_diagnostic(errors::no_function_expression_name(name));
    }

    let TransformedParameters { parameters, mut statements, has_dot_dot_dot } = transform_parameters(state, node);

    let body = node.body().expect("a function expression has a body");
    if body.kind() != Kind::Block && returns_to_nobody(state, node, body) {
        state.unused_results.insert(node);
    }
    let is_async = has_syntactic_modifier(node, ModifierFlags::Async);
    let is_generator = node.body_data().is_some_and(|b| b.asterisk_token.is_some());
    let live = crate::plugins::live::push_function(state, parameters.len(), &statements);
    let lower = |state: &mut TransformState<'_>| {
        if body.kind() == Kind::Block {
            transform_statement_list(state, Some(body), body.statements())
        } else if state.unused_results.contains(&node) {
            transform_expression_statement_inner(state, body)
        } else {
            transform_return_statement_inner(state, body)
        }
    };
    statements.extend(if is_generator { transform_generator_body(state, node, lower) } else { lower(state) });
    if has_dot_dot_dot {
        forward_rest(&mut statements);
    }
    crate::plugins::live::pop(state, live);

    if is_generator && is_async {
        state.add_diagnostic(errors::no_async_generator_functions(node));
    }

    let effects = (!is_async && !is_generator).then(|| get_function_effects(&parameters, &statements));
    let mut expression = create::function(parameters, has_dot_dot_dot, statements);
    // (a generator's code is in the function that it makes)
    create::set_native(&mut expression, !is_generator && state.native_functions.contains(&node));

    if is_async {
        let callee = state.ts(node, "async");
        expression = create::call(callee, vec![expression]);
    } else if let Some(effects) = effects {
        set_call_effects(&mut expression, Arc::new(effects));
    }

    expression
}
