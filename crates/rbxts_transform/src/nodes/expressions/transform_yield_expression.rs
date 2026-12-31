//! `nodes/expressions/transformYieldExpression.ts`

use rbxts_luau::{AnyIdentifier, Expr, create};
use tsrs_ast::Node;
use tsrs_core::P;

use crate::classes::prereqs::{Prereqs, temp_id};
use crate::classes::transform_state::TransformState;
use crate::nodes::expressions::transform_expression::transform_expression;
use crate::util::binding::create_array_binding_accessor::has_callable_next;
use crate::util::create_spread_loop::create_value_loop;
use crate::util::symbols::is_used_as_statement;
use crate::util::types::{is_any_type, is_array_type, is_definitely_type, is_iterable_type};

/// rbxts-rs: the function that yields a value, a parameter of the generator's body (`transform_generator_body`).
fn yield_function(state: &TransformState<'_>) -> Expr {
    state.yield_ids.last().expect("a yield is in a generator").clone().into()
}

/// rbxts-rs: `yield*` over a value that has no `next` when the code runs: a loop that yields each value. roblox-ts calls
/// that `next` anyway.
fn yield_each_value(
    state: &mut TransformState<'_>,
    prereqs: &mut Prereqs,
    node: P<Node>,
    expression_node: P<Node>,
    expression: Expr,
) -> Expr {
    let yield_function = yield_function(state);
    let yield_value = |value: Expr| vec![create::call_statement(create::call(yield_function.clone(), vec![value]))];
    let t = state.get_type(expression_node);
    let statements = if is_definitely_type(state, t, &[&is_array_type]) {
        let value = temp_id("value");
        let ids = vec![AnyIdentifier::Temporary(temp_id("")), AnyIdentifier::Temporary(value.clone())];
        vec![create::for_in(ids, expression, yield_value(value.into()))]
    } else {
        create_value_loop(state, prereqs, expression_node, expression, yield_value)
    };
    prereqs.push_list(statements);
    if is_used_as_statement(state, node) { Expr::None } else { Expr::Nil }
}

/// `yield x`: `_yield(x)`. `yield* it`: `TS.yieldAll(_yield, it)`, which passes each received value on, and
/// returns the delegate's return value.
///
/// rbxts-rs: roblox-ts writes the loop of `TS.yieldAll` here, which can't close the delegate when the generator is.
pub fn transform_yield_expression(state: &mut TransformState<'_>, prereqs: &mut Prereqs, node: P<Node>) -> Expr {
    let yield_expression = node.as_yield_expression();
    let Some(expression_node) = yield_expression.expression else {
        return create::call(yield_function(state), Vec::new());
    };

    let expression = transform_expression(state, prereqs, expression_node);
    if yield_expression.asterisk_token.is_none() {
        return create::call(yield_function(state), vec![expression]);
    }

    let t = state.get_type(expression_node);
    if !is_definitely_type(state, t, &[&has_callable_next, &is_iterable_type, &is_any_type]) {
        return yield_each_value(state, prereqs, node, expression_node, expression);
    }

    create::call(state.ts(node, "yieldAll"), vec![yield_function(state), expression])
}
