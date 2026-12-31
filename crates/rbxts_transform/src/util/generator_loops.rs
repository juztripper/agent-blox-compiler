//! rbxts-rs: leaving a `for … of` loop over a generator before the generator is done. JavaScript then calls the
//! iterator's `return`, which runs the `finally` blocks that the generator is inside of. roblox-ts leaves the generator
//! where it is.
//!
//! `break` closes it after the loop, and `return` before it returns: `return TS.close(_iterator, value)`. An error that
//! leaves the loop does not close it.

use rbxts_luau::{Expr, TemporaryIdentifier, create};
use tsrs_ast::Node;
use tsrs_core::P;

use crate::classes::transform_state::TransformState;
use crate::util::is_blocked_by_try_statement::try_around_return;

/// `TS.close(_iterator)`
pub fn close_generator(state: &mut TransformState<'_>, node: P<Node>, iterator: TemporaryIdentifier) -> Expr {
    create::call(state.ts(node, "close"), vec![iterator.into()])
}

/// What a `return` at `node` returns, when it leaves loops over generators that `node` is in: the values, passed
/// through a `TS.close` for each loop, from the inner to the outer. In a block of a try statement that is a function, only
/// the loops inside the block: the ones around the try statement are left when it returns itself.
pub fn close_loops_around(state: &mut TransformState<'_>, node: P<Node>, mut values: Vec<Expr>) -> Vec<Expr> {
    if state.generator_loops.is_empty() {
        return values;
    }
    let end = try_around_return(node);
    let mut current = Some(node);
    while let Some(ancestor) = current
        && Some(ancestor) != end
        && !tsrs_ast::is_function_like(Some(ancestor))
    {
        if let Some(iterator) = state.generator_loops.get(&ancestor).cloned() {
            values.insert(0, iterator.into());
            values = vec![create::call(state.ts(node, "close"), values)];
        }
        current = ancestor.parent();
    }
    values
}
