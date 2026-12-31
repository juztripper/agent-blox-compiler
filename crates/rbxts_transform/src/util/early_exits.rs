//! rbxts-rs: how a statement can leave the loop or the function around it.

use tsrs_ast::{Kind, Node};
use tsrs_core::P;

/// The statements in a loop's body or a block that leave it.
#[derive(Clone, Copy, Debug, Default)]
pub struct EarlyExits {
    /// A `break` of a loop or switch around it.
    pub breaks: bool,
    /// A `continue` of a loop around it.
    pub continues: bool,
    /// A `return` of the function around it.
    pub returns: bool,
}

impl EarlyExits {
    /// The exits in `body`, a loop's statement or a block.
    pub fn of(body: P<Node>) -> EarlyExits {
        let mut exits = EarlyExits::default();
        exits.visit(body, true, true);
        exits
    }

    /// `breaks` and `continues`: such a statement here is one of the body's.
    fn visit(&mut self, node: P<Node>, mut breaks: bool, mut continues: bool) {
        match node.kind() {
            Kind::BreakStatement => self.breaks |= breaks,
            Kind::ContinueStatement => self.continues |= continues,
            Kind::ReturnStatement => self.returns = true,
            Kind::SwitchStatement => breaks = false,
            _ if tsrs_ast::is_iteration_statement(node, false) => (breaks, continues) = (false, false),
            _ if tsrs_ast::is_function_like(Some(node)) => return,
            _ => {}
        }
        node.for_each_child(&mut |child| {
            self.visit(child, breaks, continues);
            false
        });
    }
}

/// Whether nothing after `statement` runs, as far as its form tells: `return`, `throw`, `break` or `continue` at the end
/// of every path.
pub fn always_exits(statement: P<Node>) -> bool {
    match statement.kind() {
        Kind::ReturnStatement | Kind::ThrowStatement | Kind::BreakStatement | Kind::ContinueStatement => true,
        Kind::Block => statement.statements().last().is_some_and(|&last| always_exits(last)),
        Kind::IfStatement => {
            let statement = statement.as_if_statement();
            statement.else_statement.is_some_and(always_exits) && always_exits(statement.then_statement)
        }
        Kind::TryStatement => {
            let statement = statement.as_try_statement();
            statement.finally_block.is_some_and(always_exits)
                || always_exits(statement.try_block)
                    && statement.catch_clause.is_none_or(|clause| always_exits(clause.as_catch_clause().block))
        }
        _ => false,
    }
}
