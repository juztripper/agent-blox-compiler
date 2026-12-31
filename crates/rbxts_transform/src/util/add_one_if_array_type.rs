//! `util/addOneIfArrayType.ts`

use rbxts_luau::Expr;
use tsrs_ast::{Kind, Node};
use tsrs_checker::Type;
use tsrs_core::P;

use crate::classes::transform_state::TransformState;
use crate::shared::diagnostics::errors;
use crate::util::offset::offset;
use crate::util::types::{is_array_type, is_definitely_type, is_mixed_array_type, is_string_type, is_undefined_type};

/// The key of the access is a string, not an index: a field that the type of an array adds (`T[] & { name: string }`).
fn has_string_key(state: &mut TransformState<'_>, node: P<Node>, key: &Expr) -> bool {
    matches!(key, Expr::String(_))
        || node.kind() == Kind::ElementAccessExpression && {
            let t = state.get_type(node.as_element_access_expression().argument_expression);
            is_definitely_type(state, t, &[&is_string_type])
        }
}

/// Arrays index from 1 in Luau. `node` is the access, for the error that a value which may be an array or not gets.
pub fn add_one_if_array_type(state: &mut TransformState<'_>, node: P<Node>, t: P<Type>, expression: Expr) -> Expr {
    // rbxts-rs: roblox-ts adds 1 to these too, which fails at runtime
    if has_string_key(state, node, &expression) {
        return expression;
    }
    if is_definitely_type(state, t, &[&is_array_type, &is_undefined_type]) {
        return offset(expression, 1.0);
    }
    // rbxts-rs: roblox-ts reads the wrong item of the array
    if is_mixed_array_type(state, t) {
        state.add_diagnostic(errors::no_mixed_array_index(node));
    }
    expression
}
