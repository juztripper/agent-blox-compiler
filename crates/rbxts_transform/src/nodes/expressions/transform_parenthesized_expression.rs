//! `nodes/expressions/transformParenthesizedExpression.ts`

use rbxts_luau::{BinaryOperator, Expr, create};
use tsrs_ast::{Kind, Node};
use tsrs_core::P;

use crate::classes::prereqs::Prereqs;
use crate::classes::transform_state::TransformState;
use crate::nodes::expressions::transform_expression::transform_expression;
use crate::util::traversal::{skip_downwards, skip_upwards};

/// Whether the parentheses are where Luau takes one value of a call anyway: a receiver, an operand, a branch of `?:`,
/// the value of one variable or property.
fn takes_one_value(node: P<Node>) -> bool {
    let child = skip_upwards(node);
    let Some(parent) = child.parent() else { return false };
    match parent.kind() {
        Kind::PropertyAccessExpression
        | Kind::ElementAccessExpression
        | Kind::PrefixUnaryExpression
        | Kind::ConditionalExpression
        | Kind::PropertyAssignment => true,
        Kind::CallExpression | Kind::NewExpression => parent.expression() == Some(child),
        Kind::BinaryExpression => {
            let operator = parent.as_binary_expression().operator_token.kind();
            operator != Kind::CommaToken && !tsrs_ast::is_assignment_operator(operator)
        }
        Kind::VariableDeclaration => parent.name().is_some_and(|name| name.kind() == Kind::Identifier),
        _ => false,
    }
}

fn is_comparison(operator: BinaryOperator) -> bool {
    use BinaryOperator::{Eq, Ge, Gt, Le, Lt, Ne};
    matches!(operator, Eq | Ne | Lt | Le | Gt | Ge)
}

/// Whether the parentheses are an operand of `===` or `!==`.
fn is_compared(node: P<Node>) -> bool {
    skip_upwards(node).parent().is_some_and(|parent| {
        parent.kind() == Kind::BinaryExpression
            && matches!(
                parent.as_binary_expression().operator_token.kind(),
                Kind::EqualsEqualsEqualsToken | Kind::ExclamationEqualsEqualsToken
            )
    })
}

/// `(x)`: parentheses are kept unless the inner expression is simple or an array.
///
/// rbxts-rs: only those around a call are kept, where they make one value of all that it returns. The writer adds the
/// ones that Luau's precedence needs, so roblox-ts writes `(part:FindFirstChild("A")):Destroy()` for no reason.
pub fn transform_parenthesized_expression(
    state: &mut TransformState<'_>,
    prereqs: &mut Prereqs,
    node: P<Node>,
) -> Expr {
    let inner = node.expression().expect("parentheses have an expression");
    let expression = transform_expression(state, prereqs, skip_downwards(inner));
    let has_meaning = match &expression {
        Expr::Call(_) | Expr::MethodCall(_) | Expr::VarArgs => !takes_one_value(node),
        // `(a < b) == c` reads better than `a < b == c`, which is the same
        Expr::Binary(binary) => is_comparison(binary.operator) && is_compared(node),
        _ => false,
    };
    if has_meaning { create::paren(expression) } else { expression }
}
