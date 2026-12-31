//! `util/addOneIfArrayType.ts`

use rbxts_luau::{Expr, create};
use tsrs_ast::{Kind, Node};
use tsrs_checker::Type;
use tsrs_core::P;

use crate::classes::transform_state::TransformState;
use crate::shared::diagnostics::errors;
use crate::util::offset::offset;
use crate::util::types::{
    is_array_type, is_definitely_type, is_mixed_array_type, is_string_type, is_undefined_type, string_literal_value,
};

/// The index that JavaScript reads from a key that is text: 1 for `"1"`, none for `"01"` and `"label"`.
fn index_from_text(text: &str) -> Option<u32> {
    text.parse::<u32>().ok().filter(|index| index.to_string() == text)
}

fn is_field_name_type(state: &mut TransformState<'_>, t: P<Type>) -> bool {
    is_string_type(state, t) && string_literal_value(t).is_none_or(|text| index_from_text(text).is_none())
}

/// The key of the access is no index, but the name of a field that the type of an array adds (`T[] & { name: string }`).
fn is_field_name(state: &mut TransformState<'_>, node: P<Node>, key: &Expr) -> bool {
    matches!(key, Expr::String(_))
        || node.kind() == Kind::ElementAccessExpression && {
            let t = state.get_type(node.as_element_access_expression().argument_expression);
            is_definitely_type(state, t, &[&is_field_name_type])
        }
}

/// Arrays index from 1 in Luau. `node` is the access, for the error that a value which may be an array or not gets.
pub fn add_one_if_array_type(state: &mut TransformState<'_>, node: P<Node>, t: P<Type>, expression: Expr) -> Expr {
    if is_definitely_type(state, t, &[&is_array_type, &is_undefined_type]) {
        if let Expr::String(text) = &expression
            && let Some(index) = index_from_text(&text.value)
        {
            return create::number(f64::from(index) + 1.0);
        }
        // rbxts-rs: roblox-ts adds 1 to a name too, which fails at runtime
        return if is_field_name(state, node, &expression) { expression } else { offset(expression, 1.0) };
    }
    // rbxts-rs: roblox-ts reads the wrong item of the array
    if is_mixed_array_type(state, t) && !is_field_name(state, node, &expression) {
        state.add_diagnostic(errors::no_mixed_array_index(node));
    }
    expression
}
