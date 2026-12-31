//! `nodes/transformLogicalOrCoalescingAssignmentExpression.ts`: `??=`, `&&=` and `||=`.

use rbxts_luau::evaluation::node::LuauNode;
use rbxts_luau::{AssignmentOperator, BinaryOperator, Binding, ElseBody, Expr, Stmt, UnaryOperator, create};
use tsrs_ast::{Kind, Node};
use tsrs_core::P;

use crate::classes::prereqs::Prereqs;
use crate::classes::transform_state::TransformState;
use crate::nodes::expressions::transform_expression::transform_expression;
use crate::nodes::transform_writable::{capture_writable_assignment_target, transform_writable_expression};
use crate::util::create_truthiness_checks::create_truthiness_checks;
use crate::util::evaluation::effects::{add_effects, get_effects, get_effects_of_statements, get_intrinsic_effects};
use crate::util::evaluation::facts::{get_binding, is_constant_reference};
use crate::util::fold::negate;
use crate::util::traversal::skip_downwards;

/// Loop variables can use temporary identifiers, but only compiler-owned temporaries have temporary bindings.
fn can_rebind(expression: &Expr) -> bool {
    expression.is_any_identifier()
        && !is_constant_reference(expression)
        && !matches!(get_binding(expression), Some(Binding::Temp(_)))
}

fn can_rebind_target(writable: &Expr) -> bool {
    match writable {
        Expr::PropertyAccess(access) => can_rebind(&access.expression),
        Expr::ComputedIndex(access) => can_rebind(&access.expression) || can_rebind(&access.index),
        _ => false,
    }
}

/// `transformLogicalOrCoalescingAssignmentExpression`: the assignment as prerequisites. The value is the selected
/// one, without reading a member again after `__newindex`; as a statement it is the target.
pub fn transform_logical_or_coalescing_assignment_expression(
    state: &mut TransformState<'_>,
    prereqs: &mut Prereqs,
    node: P<Node>,
    used_as_statement: bool,
) -> Expr {
    let binary = node.as_binary_expression();
    let mut writable = transform_writable_expression(state, prereqs, skip_downwards(binary.left), true);
    let mut branch = Prereqs::new();
    let value = transform_expression(state, &mut branch, binary.right());

    // complex targets are already saved, so only mutable names need a scan of the right-hand side
    if can_rebind_target(&writable) {
        // the initial lookup can invoke __index before any work of the right-hand side
        let mut earlier = get_intrinsic_effects(LuauNode::Expr(&writable));
        add_effects(&mut earlier, &get_effects_of_statements(&branch.statements));
        writable = capture_writable_assignment_target(prereqs, writable, &earlier, &get_effects(&value), false);
    }

    let result =
        if used_as_statement { writable.clone() } else { prereqs.push_to_var_if_non_id(writable.clone(), "value") };
    let condition = match binary.operator_token.kind() {
        Kind::QuestionQuestionEqualsToken => create::binary(result.clone(), BinaryOperator::Eq, Expr::Nil),
        operator => {
            let checks = create_truthiness_checks(state, prereqs, result.clone(), binary.left);
            if operator == Kind::BarBarEqualsToken { negate(checks) } else { checks }
        }
    };

    branch.push(create::assignment(result.clone(), AssignmentOperator::Assign, value));
    if !used_as_statement && !writable.is_any_identifier() {
        branch.push(create::assignment(writable, AssignmentOperator::Assign, result.clone()));
    }
    prereqs.push(create::if_stmt(condition, branch.statements, ElseBody::default()));
    result
}

/// `transformLogicalOrCoalescingAssignmentExpressionStatement`
pub fn transform_logical_or_coalescing_assignment_expression_statement(
    state: &mut TransformState<'_>,
    node: P<Node>,
) -> Vec<Stmt> {
    let mut prereqs = Prereqs::new();
    transform_logical_or_coalescing_assignment_expression(state, &mut prereqs, node, true);
    prereqs.statements
}
