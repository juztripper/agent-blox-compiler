//! `nodes/statements/transformDoStatement.ts`

use rbxts_luau::{AssignmentOperator, ElseBody, Expr, Stmt, UnaryOperator, create};
use tsrs_ast::{Kind, Node};
use tsrs_core::P;

use crate::classes::prereqs::{Prereqs, temp_id};
use crate::classes::transform_state::TransformState;
use crate::nodes::expressions::transform_expression::transform_expression;
use crate::nodes::transform_statement_list::transform_body;
use crate::plugins::live::LiveFrame;
use crate::util::create_truthiness_checks::create_truthiness_checks;
use crate::util::traversal::continues_loop_around;

/// When the loop stops: `not condition`, and `x` for `while (!x)`, with the statements that it needs first.
struct StopCondition {
    prereqs: Vec<Stmt>,
    stop: Expr,
}

fn transform_condition(state: &mut TransformState<'_>, node: P<Node>) -> StopCondition {
    let mut expression = node.as_do_statement().expression;
    let mut is_negated = false;
    if expression.kind() == Kind::PrefixUnaryExpression {
        let unary = expression.as_prefix_unary_expression();
        if unary.operator == Kind::ExclamationToken {
            expression = unary.operand;
            is_negated = true;
        }
    }

    let mut prereqs = Prereqs::new();
    let transformed = transform_expression(state, &mut prereqs, expression);
    let condition = create_truthiness_checks(state, &mut prereqs, transformed, expression);
    let stop = if is_negated { condition } else { create::unary(UnaryOperator::Not, condition) };
    StopCondition { prereqs: prereqs.statements, stop }
}

/// `transformDoStatement`: `repeat do … end until not condition`. The body sits in a `do` block so its locals are out
/// of scope in the condition, as in JavaScript.
///
/// rbxts-rs: fixes `continue` when the condition needs statements before it. A Luau `continue` jumps to the `until`,
/// over those statements, so `while (++i < 5)` never ended, and a script that declares a local there doesn't load. Such
/// a loop tests the condition at the start of the next round instead (`transform_do_statement_with_continue`).
pub fn transform_do_statement(state: &mut TransformState<'_>, node: P<Node>) -> Vec<Stmt> {
    let statement = node.as_do_statement().statement();
    let (statements, condition) = if continues_loop_around(statement) {
        let condition = transform_condition(state, node);
        if !condition.prereqs.is_empty() {
            return transform_do_statement_with_continue(state, statement, condition);
        }
        (transform_body(state, statement), condition)
    } else {
        (transform_body(state, statement), transform_condition(state, node))
    };

    let mut repeat_statements = vec![create::do_stmt(statements)];
    repeat_statements.extend(condition.prereqs);
    vec![create::repeat_stmt(repeat_statements, condition.stop)]
}

/// ```lua
/// local _shouldCheck = false
/// while true do
///     if _shouldCheck then
///         i += 1
///         if not (i < 5) then
///             break
///         end
///     else
///         _shouldCheck = true
///     end
///     -- body
/// end
/// ```
fn transform_do_statement_with_continue(
    state: &mut TransformState<'_>,
    body: P<Node>,
    condition: StopCondition,
) -> Vec<Stmt> {
    let should_check = temp_id("shouldCheck");
    let mut result = vec![create::local(should_check.clone(), Some(Expr::False))];
    let mut check = condition.prereqs;
    check.push(create::if_stmt(condition.stop, vec![create::break_stmt()], ElseBody::default()));
    let start_checking = create::assignment(should_check.clone().into(), AssignmentOperator::Assign, Expr::True);
    let mut statements = vec![create::if_stmt(should_check.into(), check, ElseBody::Block(vec![start_checking]))];

    let live = crate::plugins::live::push(state, || LiveFrame::block(&result));
    statements.extend(transform_body(state, body));
    crate::plugins::live::pop(state, live);

    result.push(create::while_stmt(Expr::True, statements));
    result
}
