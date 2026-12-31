//! `util/addOneIfArrayType.ts`

use rbxts_luau::Expr;
use tsrs_ast::Node;
use tsrs_checker::Type;
use tsrs_core::P;

use crate::classes::transform_state::TransformState;
use crate::shared::diagnostics::errors;
use crate::util::offset::offset;
use crate::util::types::{is_array_type, is_definitely_type, is_mixed_array_type, is_undefined_type};

/// Arrays index from 1 in Luau. `node` is the access, for the error that a value which may be an array or not gets.
pub fn add_one_if_array_type(state: &mut TransformState<'_>, node: P<Node>, t: P<Type>, expression: Expr) -> Expr {
    if is_definitely_type(state, t, &[&is_array_type, &is_undefined_type]) {
        return offset(expression, 1.0);
    }
    // rbxts-rs: roblox-ts reads the wrong item of the array
    if !matches!(expression, Expr::String(_)) && is_mixed_array_type(state, t) {
        state.add_diagnostic(errors::no_mixed_array_index(node));
    }
    expression
}
