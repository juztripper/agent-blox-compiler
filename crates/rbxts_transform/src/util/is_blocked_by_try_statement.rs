//! `util/isBlockedByTryStatement.ts`: which statements can't leave their function, because it is only the function of a
//! block of a try statement.

use tsrs_ast::{Kind, Node};
use tsrs_core::P;

use crate::classes::transform_state::TransformState;

/// The try statement for whose block `node` is in a Luau function, unless `stop` finds one of the ancestors (or `node`)
/// before.
///
/// rbxts-rs: a `catch` block without a `finally` is no function (`transform_try_statement`), so it blocks nothing.
fn enclosing_try(node: P<Node>, stop: impl Fn(P<Node>) -> bool) -> Option<P<Node>> {
    let (mut current, mut inner) = (Some(node), None);
    while let Some(ancestor) = current {
        if ancestor.kind() == Kind::TryStatement {
            let statement = ancestor.as_try_statement();
            if statement.finally_block.is_some() || inner != statement.catch_clause {
                return Some(ancestor);
            }
        } else if stop(ancestor) {
            return None;
        }
        (current, inner) = (ancestor.parent(), current);
    }
    None
}

/// The try statement that a `return` at `node` has to go through.
pub fn try_around_return(node: P<Node>) -> Option<P<Node>> {
    enclosing_try(node, |a| tsrs_ast::is_function_like(Some(a)))
}

/// The try statement that a `break` at `node` has to go through, inside its loop or switch.
pub fn try_around_break(node: P<Node>) -> Option<P<Node>> {
    enclosing_try(node, |a| {
        tsrs_ast::is_iteration_statement(a, false)
            || a.kind() == Kind::SwitchStatement
            || tsrs_ast::is_function_like(Some(a))
    })
}

/// A `return` inside a try statement of the same function.
pub fn is_return_blocked_by_try_statement(node: P<Node>) -> bool {
    try_around_return(node).is_some()
}

/// A `break` inside a try statement of the same loop or switch.
pub fn is_break_blocked_by_try_statement(node: P<Node>) -> bool {
    try_around_break(node).is_some()
}

/// A `continue` inside a try statement of the same loop, or of the same switch if that is a block to leave first. A
/// switch that is written as an `if … else` is none.
pub fn is_continue_blocked_by_try_statement(state: &TransformState<'_>, node: P<Node>) -> bool {
    enclosing_try(node, |a| {
        tsrs_ast::is_iteration_statement(a, false)
            || a.kind() == Kind::SwitchStatement && !state.if_chain_switches.contains(&a)
            || tsrs_ast::is_function_like(Some(a))
    })
    .is_some()
}
