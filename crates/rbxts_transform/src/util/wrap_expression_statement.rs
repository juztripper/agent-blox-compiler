//! `util/wrapExpressionStatement.ts`

use rbxts_luau::{BinaryOperator, ElseBody, Expr, Stmt, UnaryOperator, create};

use crate::classes::prereqs::temp_id;
use crate::util::wrap_return_if_lua_tuple::get_tuple_call;

/// `if condition then … else … end`, without the sides that do nothing.
pub fn create_effect_if(condition: Expr, statements: Vec<Stmt>, otherwise: Vec<Stmt>) -> Vec<Stmt> {
    match (statements.is_empty(), otherwise.is_empty()) {
        (true, true) => wrap_expression_statement(condition),
        (true, false) => {
            vec![create::if_stmt(create::unary(UnaryOperator::Not, condition), otherwise, ElseBody::default())]
        }
        _ => vec![create::if_stmt(condition, statements, ElseBody::Block(otherwise))],
    }
}

/// The value is a call, or an `and`, `or` or `if` that may end with one.
fn ends_with_call(node: &Expr) -> bool {
    match node {
        Expr::Binary(binary) => {
            matches!(binary.operator, BinaryOperator::And | BinaryOperator::Or) && ends_with_call(&binary.right)
        }
        Expr::If(node) => ends_with_call(&node.expression) || ends_with_call(&node.alternative),
        Expr::Parenthesized(node) => ends_with_call(&node.expression),
        node => node.is_call(),
    }
}

/// An expression evaluated for its effects: a call statement, nothing for a temporary or `None`, else
/// `local _ = expression`.
///
/// rbxts-rs: also nothing for other plain values, and `if a then b() end` for `a and b()`.
pub fn wrap_expression_statement(node: Expr) -> Vec<Stmt> {
    let node = get_tuple_call(node).unwrap_or_else(|value| value);
    if !ends_with_call(&node) {
        return match node {
            Expr::TemporaryIdentifier(_)
            | Expr::Identifier(_)
            | Expr::None
            | Expr::Nil
            | Expr::True
            | Expr::False
            | Expr::Number(_)
            | Expr::String(_) => Vec::new(),
            node => vec![create::local(temp_id(""), Some(node))],
        };
    }
    match node {
        Expr::Parenthesized(node) => wrap_expression_statement(node.expression),
        Expr::Binary(node) => {
            let condition = match node.operator {
                BinaryOperator::Or => create::unary(UnaryOperator::Not, node.left),
                _ => node.left,
            };
            create_effect_if(condition, wrap_expression_statement(node.right), Vec::new())
        }
        Expr::If(node) => create_effect_if(
            node.condition,
            wrap_expression_statement(node.expression),
            wrap_expression_statement(node.alternative),
        ),
        call => vec![create::call_statement(call)],
    }
}
