//! `nodes/expressions/transformSpreadElement.ts`: spread in call and `new` arguments (array literals handle their
//! own spread elements).

use rbxts_luau::{Expr, create, globals};
use tsrs_ast::{Kind, Node};
use tsrs_core::P;

use crate::classes::prereqs::Prereqs;
use crate::classes::transform_state::TransformState;
use crate::nodes::expressions::transform_expression::transform_expression;
use crate::shared::diagnostics::errors;
use crate::util::create_spread_loop::create_spread_loop;
use crate::util::traversal::skip_downwards;
use crate::util::types::{is_array_type, is_definitely_type, is_lua_tuple_type};
use crate::util::validate_not_any::validate_not_any_type;
use crate::util::wrap_return_if_lua_tuple::get_tuple_call;

/// `transformSpreadElement`: `unpack(array)`, collecting other iterables into an array first. A call that returns a
/// `LuaTuple` passes its values on.
pub fn transform_spread_element(state: &mut TransformState<'_>, prereqs: &mut Prereqs, node: P<Node>) -> Expr {
    let expression_node = node.expression().expect("a spread element has an expression");
    validate_not_any_type(state, expression_node);

    // array literals are caught and handled separately in transform_array_literal_expression
    let parent = node.parent().expect("a spread element has a parent");
    assert!(
        matches!(parent.kind(), Kind::CallExpression | Kind::NewExpression),
        "a spread element outside an array literal is an argument"
    );
    if parent.arguments().last() != Some(&node) {
        state.add_diagnostic(errors::no_preceding_spread_element(node));
    }

    // rbxts-rs: a rest parameter without a table
    let passed_on = skip_downwards(expression_node);
    if passed_on.kind() == Kind::Identifier
        && let Some(symbol) = state.checker.get_symbol_at_location_exported(passed_on)
        && state.forwarded_rests.contains(&symbol)
    {
        return Expr::VarArgs;
    }

    let expression = transform_expression(state, prereqs, expression_node);

    let t = state.get_type(expression_node);
    let expression = if is_lua_tuple_type(state, t) {
        match get_tuple_call(expression) {
            Ok(call) => return call,
            Err(expression) => expression,
        }
    } else {
        expression
    };
    if is_definitely_type(state, t, &[&is_array_type]) {
        create::call(globals::unpack(), vec![expression])
    } else {
        let array_id = prereqs.push_to_var(create::array(Vec::new()), "array");
        let length_id = prereqs.push_to_var(create::number(0.0), "length");
        let statements = create_spread_loop(state, prereqs, expression_node, expression, &array_id, &length_id);
        prereqs.push_list(statements);
        create::call(globals::unpack(), vec![array_id])
    }
}
