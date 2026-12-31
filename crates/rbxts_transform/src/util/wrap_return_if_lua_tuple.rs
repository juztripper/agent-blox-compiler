//! `util/wrapReturnIfLuaTuple.ts`: calls that return several values, as `LuaTuple`.

use rbxts_luau::{Expr, create};
use tsrs_ast::{Kind, Node};
use tsrs_checker::{Signature, SignatureKind, Type};
use tsrs_core::P;

use crate::classes::transform_state::TransformState;
use crate::shared::diagnostics::errors;
use crate::util::symbols::is_used_as_statement;
use crate::util::traversal::skip_downwards;
use crate::util::types::is_lua_tuple_type;
use crate::util::validate_lua_tuple::{
    describes_luau, get_validated_signature, has_single_value_declaration, has_tuple_branch, is_mixed_tuple_union,
};

/// The type that the call returns, for how many values it returns.
fn get_call_return_type(state: &mut TransformState<'_>, node: P<Node>, signature: P<Signature>) -> P<Type> {
    let return_type = state.checker.get_return_type_of_signature_exported(signature);
    let return_type = state.checker.get_non_optional_type(return_type);

    // an optional receiver can skip the call without changing the callee's return convention
    if tsrs_ast::is_optional_chain(node) && is_mixed_tuple_union(state, return_type) {
        let callee_type = state.get_type(node.expression().expect("a call has a callee"));
        let callee_type = state.checker.get_non_nullable_type(callee_type);
        for &target in state.checker.get_signatures_of_type_exported(callee_type, SignatureKind::Call) {
            if target.declaration() == signature.declaration() {
                let target_type = state.checker.get_return_type_of_signature_exported(target);
                if is_lua_tuple_type(state, target_type) {
                    return target_type;
                }
                // rbxts-rs: `world?.get(entity, A, B)`, which declares a conditional type
                if describes_luau(signature) && has_tuple_branch(state, target_type) {
                    return state.checker.get_non_nullable_type(return_type);
                }
                break;
            }
        }
    }
    return_type
}

/// `wrapReturnIfLuaTuple`: a call that returns a `LuaTuple` becomes `{ call }`. What reads it (a destructuring, a
/// `return`, a statement) takes the call back out with [`get_tuple_call`], so no table is made there.
pub fn wrap_return_if_lua_tuple(state: &mut TransformState<'_>, node: P<Node>, exp: Expr) -> Expr {
    wrap_return(state, node, exp, false)
}

/// [`wrap_return_if_lua_tuple`] for what a macro expanded to.
pub fn wrap_macro_return_if_lua_tuple(state: &mut TransformState<'_>, node: P<Node>, exp: Expr) -> Expr {
    wrap_return(state, node, exp, true)
}

fn wrap_return(state: &mut TransformState<'_>, node: P<Node>, exp: Expr, is_macro: bool) -> Expr {
    let Some(signature) = get_validated_signature(state, node) else { return exp };
    let return_type = get_call_return_type(state, node, signature);
    if !is_lua_tuple_type(state, return_type) {
        if is_mixed_tuple_union(state, return_type) {
            if !is_macro {
                state.add_diagnostic(errors::no_mixed_lua_tuple_return(node));
            } else if exp.is_call() && !is_used_as_statement(state, node) {
                // a missing `table.remove` result must still supply a single nil
                return create::paren(exp);
            }
        }
        return exp;
    }

    let callee = match node.kind() {
        Kind::TaggedTemplateExpression => node.as_tagged_template_expression().tag,
        _ => node.expression().expect("a call has a callee"),
    };
    if !exp.is_call() || has_single_value_declaration(state, signature, skip_downwards(callee), None) {
        state.add_diagnostic(errors::no_lua_tuple_type_argument(node));
        return exp;
    }
    create::array(vec![exp])
}

/// The value is `{ call }`.
pub fn is_tuple_call(value: &Expr) -> bool {
    matches!(value, Expr::Array(members) if matches!(members.as_slice(), [member] if member.is_call()))
}

/// `getTupleCall`: the call in `{ call }`, or the value as it was.
pub fn get_tuple_call(value: Expr) -> Result<Expr, Expr> {
    match value {
        Expr::Array(mut members) if members.len() == 1 && members[0].is_call() => {
            Ok(members.pop().expect("one member"))
        }
        value => Err(value),
    }
}
