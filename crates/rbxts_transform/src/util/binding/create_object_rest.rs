//! `util/binding/createObjectRest.ts`

use rbxts_luau::{AnyIdentifier, AssignmentOperator, BinaryOperator, ElseBody, Expr, UnaryOperator, create};
use tsrs_ast::Node;
use tsrs_checker::Type;
use tsrs_core::P;

use crate::classes::prereqs::{Prereqs, temp_id};
use crate::classes::transform_state::TransformState;
use crate::shared::diagnostics::errors;
use crate::util::types::{has_type, is_roblox_userdata_type};

/// `createObjectRest`: `{ ...rest }` of `source`, a table of the members whose keys are not in `keys` (the keys the
/// pattern has already extracted). Returns the rest table.
pub fn create_object_rest(
    state: &mut TransformState<'_>,
    prereqs: &mut Prereqs,
    node: P<Node>,
    t: P<Type>,
    source: Expr,
    keys: &[Expr],
) -> Expr {
    // rbxts-rs: only what isn't a table; roblox-ts refuses every type of `@rbxts/types`, such as `RequestAsyncResponse`
    if has_type(state, t, is_roblox_userdata_type) {
        state.add_diagnostic(errors::no_rest_spreading_of_roblox_types(node));
        return Expr::None;
    }

    let rest = prereqs.push_to_var(create::map(Vec::new()), "rest");
    let key_id = temp_id("key");
    let value_id = temp_id("value");
    let key = Expr::TemporaryIdentifier(key_id.clone());
    let mut statements = vec![create::assignment(
        create::computed_index(rest.clone(), key.clone()),
        AssignmentOperator::Assign,
        Expr::TemporaryIdentifier(value_id.clone()),
    )];
    if !keys.is_empty() {
        let condition = if keys.len() == 1 {
            create::binary(key.clone(), BinaryOperator::Ne, keys[0].clone())
        } else {
            let extracted = prereqs.push_to_var(create::set(keys.to_vec()), "extracted");
            create::unary(UnaryOperator::Not, create::computed_index(extracted, key.clone()))
        };
        statements = vec![create::if_stmt(condition, statements, ElseBody::default())];
    }
    prereqs.push(create::for_in(
        vec![AnyIdentifier::Temporary(key_id), AnyIdentifier::Temporary(value_id)],
        source,
        statements,
    ));
    rest
}
