//! rbxts-rs: expressions that roblox-ts writes in full where Luau has a shorter one: `not (a == b)`, and comparisons of
//! what `indexOf` and `size` give.

use rbxts_luau::{BinaryOperator, Expr, UnaryOperator, create};

use crate::util::get_literal_number_value::get_literal_number_value;
use crate::util::offset::offset;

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

/// `not condition` where only its truth matters: `x` for `not x`, which can be `nil`.
pub fn negate_condition(condition: Expr) -> Expr {
    match condition {
        Expr::Unary(unary) if unary.operator == UnaryOperator::Not => unary.expression,
        condition => negate(condition),
    }
}

fn without_parentheses(mut expression: &Expr) -> &Expr {
    while let Expr::Parenthesized(inner) = expression {
        expression = &inner.expression;
    }
    expression
}

/// `table.find(…) or 0` in `(table.find(…) or 0) - 1`, which is `list.indexOf(…)`.
fn position_of_index_of(expression: &Expr) -> Option<&Expr> {
    let Expr::Binary(offset) = without_parentheses(expression) else { return None };
    if offset.operator != BinaryOperator::Sub || get_literal_number_value(&offset.right) != Some(1.0) {
        return None;
    }
    let position = without_parentheses(&offset.left);
    let Expr::Binary(or) = position else { return None };
    let Expr::Call(call) = &or.left else { return None };
    let Expr::PropertyAccess(callee) = &call.expression else { return None };
    let is_find = callee.name == "find" && matches!(&callee.expression, Expr::Identifier(id) if id.name == "table");
    (is_find && or.operator == BinaryOperator::Or && get_literal_number_value(&or.right) == Some(0.0))
        .then_some(position)
}

/// The answers of `value operator literal`, or `literal operator value`, for the numbers `values`.
fn compare(operator: BinaryOperator, literal: f64, literal_is_left: bool, values: [f64; 2]) -> Option<[bool; 2]> {
    let answer = |value: f64| {
        let (a, b) = if literal_is_left { (literal, value) } else { (value, literal) };
        Some(match operator {
            BinaryOperator::Eq => a == b,
            BinaryOperator::Ne => a != b,
            BinaryOperator::Lt => a < b,
            BinaryOperator::Le => a <= b,
            BinaryOperator::Gt => a > b,
            BinaryOperator::Ge => a >= b,
            _ => return None,
        })
    };
    Some([answer(values[0])?, answer(values[1])?])
}

/// The comparison `left operator right`, shorter where one side is a number and the other
/// - `list.indexOf(value)`, which only asks whether the value is there: `table.find(list, value) ~= nil`;
/// - `if condition then 0 else 1`, for which the `size` macro of sets and maps gives `next(map) == nil`.
pub fn fold_comparison(left: Expr, operator: BinaryOperator, right: Expr) -> Expr {
    let (value, literal, literal_is_left) = match (get_literal_number_value(&left), get_literal_number_value(&right)) {
        (None, Some(literal)) => (&left, literal, false),
        (Some(literal), None) => (&right, literal, true),
        _ => return create::binary(left, operator, right),
    };
    if let Some(Expr::Binary(position)) = position_of_index_of(value) {
        // -1 against every index: as long as 0 and a very large index give the same answer
        let found = compare(operator, literal, literal_is_left, [0.0, 9e15]);
        let missing = compare(operator, literal, literal_is_left, [-1.0, -1.0]);
        if let (Some([first, last]), Some([missing, _])) = (found, missing)
            && first == last
            && first != missing
            && (literal == -1.0 || literal == 0.0)
        {
            let operator = if missing { BinaryOperator::Eq } else { BinaryOperator::Ne };
            return create::binary(position.left.clone(), operator, Expr::Nil);
        }
    }
    if let Expr::If(either) = without_parentheses(value)
        && matches!(&either.condition, Expr::Binary(c) if matches!(c.operator, BinaryOperator::Eq | BinaryOperator::Ne))
        && let (Some(a), Some(b)) =
            (get_literal_number_value(&either.expression), get_literal_number_value(&either.alternative))
        && let Some([a, b]) = compare(operator, literal, literal_is_left, [a, b])
        && a != b
    {
        return if a { either.condition.clone() } else { negate(either.condition.clone()) };
    }
    create::binary(left, operator, right)
}

/// `list.indexOf(value) + n` without the 1 that `indexOf` takes off, or `None` for any other sum: only for whole
/// numbers is `x - 1 + 1` always `x`.
pub fn fold_index_of_sum(left: &Expr, right: &Expr, sign: f64) -> Option<Expr> {
    let position = position_of_index_of(left)?;
    let addend = get_literal_number_value(right).filter(|n| n.fract() == 0.0 && n.abs() < 1e9)?;
    Some(offset(position.clone(), addend * sign - 1.0))
}
