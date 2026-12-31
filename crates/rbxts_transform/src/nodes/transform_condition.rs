//! rbxts-rs: conditions, of which only the truth matters, such as that of an `if`. roblox-ts makes a value of the whole
//! expression and checks that; here each operand of `&&`, `||` and `!` has its own checks:
//! `if hp ~= 0 and hp == hp and hp and name ~= "" and name then`.

use rbxts_luau::{AssignmentOperator, BinaryOperator, ElseBody, Expr, UnaryOperator, create};
use tsrs_ast::{Kind, Node};
use tsrs_core::P;

use crate::classes::prereqs::Prereqs;
use crate::classes::transform_state::TransformState;
use crate::nodes::expressions::transform_expression::transform_expression;
use crate::nodes::transform_logical::flatten_logical_operands;
use crate::util::create_truthiness_checks::{
    create_truthiness_checks, needs_variable_for_checks, will_create_truthiness_checks,
};
use crate::util::types::can_be_false;
use crate::util::validate_not_any::validate_not_any_type;

fn skip_parentheses(mut node: P<Node>) -> P<Node> {
    while node.kind() == Kind::ParenthesizedExpression {
        node = node.expression().expect("parentheses have an expression");
    }
    node
}

/// The operator of a node that is compiled as a condition of its operands.
fn condition_operator(node: P<Node>) -> Option<Kind> {
    match node.kind() {
        Kind::PrefixUnaryExpression => {
            Some(node.as_prefix_unary_expression().operator).filter(|&operator| operator == Kind::ExclamationToken)
        }
        Kind::BinaryExpression => Some(node.as_binary_expression().operator_token.kind()).filter(|operator| {
            matches!(operator, Kind::AmpersandAmpersandToken | Kind::BarBarToken | Kind::QuestionQuestionToken)
        }),
        _ => None,
    }
}

/// `not condition`, and `a ~= b` for `a == b`.
pub fn negate(condition: Expr) -> Expr {
    match condition {
        Expr::Binary(mut binary) if matches!(binary.operator, BinaryOperator::Eq | BinaryOperator::Ne) => {
            binary.operator =
                if binary.operator == BinaryOperator::Eq { BinaryOperator::Ne } else { BinaryOperator::Eq };
            Expr::Binary(binary)
        }
        condition => create::unary(UnaryOperator::Not, condition),
    }
}

/// `a and b and c` for `a` and `b and c`.
fn join(left: Expr, operator: BinaryOperator, right: Expr) -> Expr {
    match right {
        Expr::Binary(binary) if binary.operator == operator => {
            create::binary(join(left, operator, binary.left), operator, binary.right)
        }
        right => create::binary(left, operator, right),
    }
}

/// A Luau expression that is truthy where `node` is in JavaScript. Its value is otherwise not that of `node`.
pub fn transform_condition(state: &mut TransformState<'_>, prereqs: &mut Prereqs, node: P<Node>) -> Expr {
    let node = skip_parentheses(node);
    let Some(operator) = condition_operator(node) else {
        let expression = transform_expression(state, prereqs, node);
        return create_truthiness_checks(state, prereqs, expression, node);
    };
    // the plugins' by-kind fallback, as in `transform_expression` (docs/design.md, "Plugins")
    if let Some(claimed) = crate::plugins::dispatch::claim_expression(state, prereqs, node) {
        return create_truthiness_checks(state, prereqs, claimed, node);
    }
    match operator {
        Kind::ExclamationToken => {
            let operand = node.as_prefix_unary_expression().operand;
            validate_not_any_type(state, operand);
            match transform_condition(state, prereqs, operand) {
                Expr::Unary(unary) if unary.operator == UnaryOperator::Not => unary.expression,
                condition => negate(condition),
            }
        }
        Kind::QuestionQuestionToken => transform_coalescing_condition(state, prereqs, node),
        operator => transform_logical_condition(state, prereqs, node, operator),
    }
}

/// `a && b && c`: one expression for as long as no operand needs statements, which only run after the ones before it.
fn transform_logical_condition(
    state: &mut TransformState<'_>,
    prereqs: &mut Prereqs,
    node: P<Node>,
    operator: Kind,
) -> Expr {
    let is_and = operator == Kind::AmpersandAmpersandToken;
    let luau_operator = if is_and { BinaryOperator::And } else { BinaryOperator::Or };
    let operands = flatten_logical_operands(node, operator);
    for &operand in &operands {
        validate_not_any_type(state, operand);
    }
    let mut operands = operands.into_iter();
    let mut condition = transform_condition(state, prereqs, operands.next().expect("a left operand"));
    for operand in operands {
        let operand = skip_parentheses(operand);
        let is_condition = condition_operator(operand).is_some();
        let mut operand_prereqs = Prereqs::new();
        let value = if is_condition {
            transform_condition(state, &mut operand_prereqs, operand)
        } else {
            transform_expression(state, &mut operand_prereqs, operand)
        };

        if !operand_prereqs.statements.is_empty() {
            let checked = if is_condition {
                value
            } else {
                create_truthiness_checks(state, &mut operand_prereqs, value, operand)
            };
            let id = prereqs.push_to_var(condition, "condition");
            operand_prereqs.push(create::assignment(id.clone(), AssignmentOperator::Assign, checked));
            let goes_on = if is_and { id.clone() } else { create::unary(UnaryOperator::Not, id.clone()) };
            prereqs.push(create::if_stmt(goes_on, operand_prereqs.statements, ElseBody::default()));
            condition = id;
        } else if !is_condition && needs_variable_for_checks(state, &value, operand) {
            // the variable holds the operands so far too, as what they are is truthy or falsy in Luau as well
            let value = prereqs.push_to_var(create::binary(condition, luau_operator, value), "value");
            condition = create_truthiness_checks(state, prereqs, value, operand);
        } else {
            let checked =
                if is_condition { value } else { create_truthiness_checks(state, prereqs, value, operand) };
            condition = join(condition, luau_operator, checked);
        }
    }
    condition
}

/// `flag ?? true` where `flag` can be `false`: `flag ~= false`, and `flag or flag == nil and other`.
fn transform_coalescing_condition(state: &mut TransformState<'_>, prereqs: &mut Prereqs, node: P<Node>) -> Expr {
    let binary = node.as_binary_expression();
    let (left, right) = (binary.left, binary.right());
    let (t, left_type) = (state.get_type(node), state.get_type(left));
    if will_create_truthiness_checks(state, t) || !can_be_false(state, left_type) {
        let expression = transform_expression(state, prereqs, node);
        return create_truthiness_checks(state, prereqs, expression, node);
    }

    validate_not_any_type(state, left);
    validate_not_any_type(state, right);
    let value = transform_expression(state, prereqs, left);
    let mut right_prereqs = Prereqs::new();
    let other = transform_condition(state, &mut right_prereqs, right);
    match other {
        Expr::True => return create::binary(value, BinaryOperator::Ne, Expr::False),
        Expr::False => return value,
        _ => {}
    }
    if right_prereqs.statements.is_empty() {
        let value = prereqs.push_to_var_if_complex(value, "value");
        let is_nil = create::binary(value.clone(), BinaryOperator::Eq, Expr::Nil);
        return create::binary(value, BinaryOperator::Or, join(is_nil, BinaryOperator::And, other));
    }
    let value = prereqs.push_to_var(value, "condition");
    right_prereqs.push(create::assignment(value.clone(), AssignmentOperator::Assign, other));
    let is_nil = create::binary(value.clone(), BinaryOperator::Eq, Expr::Nil);
    prereqs.push(create::if_stmt(is_nil, right_prereqs.statements, ElseBody::default()));
    value
}
