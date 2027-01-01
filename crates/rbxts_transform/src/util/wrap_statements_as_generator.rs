//! `util/wrapStatementsAsGenerator.ts`

use rbxts_luau::{AnyIdentifier, Stmt, create};
use tsrs_ast::Node;
use tsrs_core::P;

use crate::classes::prereqs::temp_id;
use crate::classes::transform_state::TransformState;
use crate::plugins::live::LiveFrame;

/// `return TS.makeGenerator(function(_yield) body end)`, with the body that `lower` makes.
///
/// rbxts-rs: roblox-ts writes `TS.generator(function() body end)` with `coroutine.yield`, which the runtime can't tell
/// from a body that waits, as in `task.wait()`. It also puts what the parameters need (defaults, destructuring, `{ ... }`) in the inner function too,
/// where it runs at the first `next()` instead of the call, and where `...` doesn't exist.
pub fn transform_generator_body(
    state: &mut TransformState<'_>,
    node: P<Node>,
    lower: impl FnOnce(&mut TransformState<'_>) -> Vec<Stmt>,
) -> Vec<Stmt> {
    let yield_id = temp_id("yield");
    // `function(_yield)`, for plugins (`live_before_statement`)
    let live = crate::plugins::live::push(state, || LiveFrame::function(1, &[]));
    state.yield_ids.push(yield_id.clone());
    let body = lower(state);
    state.yield_ids.pop();
    crate::plugins::live::pop(state, live);

    let callee = state.ts(node, "makeGenerator");
    let parameters = vec![AnyIdentifier::Temporary(yield_id)];
    let mut function = create::function(parameters, false, body);
    create::set_native(&mut function, state.native_functions.contains(&node));
    vec![create::return_stmt(create::call(callee, vec![function]))]
}
