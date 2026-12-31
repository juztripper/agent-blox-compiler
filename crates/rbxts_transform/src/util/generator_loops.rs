//! rbxts-rs: leaving a `for … of` loop over a generator before the generator is done. JavaScript then calls the
//! iterator's `return`, which runs the `finally` blocks that the generator is inside of. roblox-ts leaves the generator
//! where it is.
//!
//! `break` closes it after the loop, and `return` before it returns: `return TS.close(_iterator, value)`. An error that
//! leaves the loop does not close it.

use rbxts_luau::{Expr, TemporaryIdentifier, create};
use tsrs_ast::{Kind, Node};
use tsrs_core::P;

use crate::classes::transform_state::TransformState;

/// Whether the body of a loop has statements that leave the loop.
#[derive(Clone, Copy, Debug, Default)]
pub struct EarlyExits {
    /// A `break` of this loop.
    pub breaks: bool,
    /// A `return` of the function around it.
    pub returns: bool,
}

impl EarlyExits {
    /// The exits in `body`, the statement of a loop.
    pub fn of(body: P<Node>) -> EarlyExits {
        let mut exits = EarlyExits::default();
        exits.visit(body, true);
        exits
    }

    fn visit(&mut self, node: P<Node>, breaks_loop: bool) {
        let mut breaks_loop = breaks_loop;
        match node.kind() {
            Kind::BreakStatement => self.breaks |= breaks_loop,
            Kind::ReturnStatement => self.returns = true,
            Kind::SwitchStatement => breaks_loop = false,
            _ if tsrs_ast::is_iteration_statement(node, false) => breaks_loop = false,
            _ if tsrs_ast::is_function_like(Some(node)) => return,
            _ => {}
        }
        node.for_each_child(&mut |child| {
            self.visit(child, breaks_loop);
            false
        });
    }

    /// The loop needs its iterator to close it.
    pub fn any(self) -> bool {
        self.breaks || self.returns
    }
}

/// `TS.close(_iterator)`
pub fn close_generator(state: &mut TransformState<'_>, node: P<Node>, iterator: TemporaryIdentifier) -> Expr {
    create::call(state.ts(node, "close"), vec![iterator.into()])
}

/// What a `return` at `node` returns, when it leaves loops over generators that `node` is in: the values, passed
/// through a `TS.close` for each loop, from the inner to the outer. A try statement's block is a function, so there the
/// loops inside it are left, and the ones around it when the try statement itself returns.
pub fn close_loops_around(state: &mut TransformState<'_>, node: P<Node>, mut values: Vec<Expr>) -> Vec<Expr> {
    let mut current = Some(node);
    while let Some(ancestor) = current
        && ancestor.kind() != Kind::TryStatement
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
