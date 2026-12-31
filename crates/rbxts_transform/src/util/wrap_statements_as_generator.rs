//! `util/wrapStatementsAsGenerator.ts`

use rbxts_luau::{Stmt, create};
use tsrs_ast::Node;
use tsrs_core::P;

use crate::classes::transform_state::TransformState;
use crate::plugins::live::LiveFrame;

/// `return TS.generator(function() body end)`, with the body that `lower` makes.
///
/// rbxts-rs: roblox-ts puts what the parameters need (defaults, destructuring, `{ ... }`) in the inner function too,
/// where it runs at the first `next()` instead of the call, and where `...` doesn't exist.
pub fn transform_generator_body(
    state: &mut TransformState<'_>,
    node: P<Node>,
    lower: impl FnOnce(&mut TransformState<'_>) -> Vec<Stmt>,
) -> Vec<Stmt> {
    // `function()`, for plugins (`live_before_statement`)
    let live = crate::plugins::live::push(state, || LiveFrame::function(0, &[]));
    let body = lower(state);
    crate::plugins::live::pop(state, live);

    let callee = state.ts(node, "generator");
    vec![create::return_stmt(create::call(callee, vec![create::function(Vec::new(), false, body)]))]
}
