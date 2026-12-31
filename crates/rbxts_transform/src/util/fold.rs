//! rbxts-rs: expressions that roblox-ts writes in full where Luau has a shorter one: `not (a == b)`.

use rbxts_luau::{BinaryOperator, Expr, UnaryOperator, create};

/// `not expression`. Only `==` and `~=` are exact opposites: `not (a < b)` is not `a >= b` when one of them is NaN.
pub fn negate(expression: Expr) -> Expr {
    fn opposite(expression: &Expr) -> Option<BinaryOperator> {
        match expression {
            Expr::Parenthesized(inner) => opposite(&inner.expression),
            Expr::Binary(binary) => match binary.operator {
                BinaryOperator::Eq => Some(BinaryOperator::Ne),
                BinaryOperator::Ne => Some(BinaryOperator::Eq),
                _ => None,
            },
            _ => None,
        }
    }
    let Some(operator) = opposite(&expression) else { return create::unary(UnaryOperator::Not, expression) };
    let mut inner = expression;
    while let Expr::Parenthesized(parenthesized) = inner {
        inner = parenthesized.expression;
    }
    let Expr::Binary(binary) = inner else { unreachable!() };
    create::binary(binary.left, operator, binary.right)
}
