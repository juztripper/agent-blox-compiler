//! `nodes/transformLogical.ts`: `&&`, `||` and `??` chains.

use rbxts_luau::{AssignmentOperator, BinaryOperator, ElseBody, Expr, Stmt, create};
use tsrs_ast::{Kind, Node};
use tsrs_core::P;

use crate::classes::prereqs::{Prereqs, temp_id_expr};
use crate::classes::transform_state::TransformState;
use crate::nodes::expressions::transform_expression::transform_expression;
use crate::nodes::statements::transform_expression_statement::transform_expression_statement_inner;
use crate::nodes::transform_condition::transform_condition;
use crate::util::create_truthiness_checks::{
    create_checks_and_value, create_truthiness_checks, will_create_truthiness_checks,
};
use crate::util::expression_chain::binary_expression_chain;
use crate::util::fold::negate_condition;
use crate::util::types::can_be_false;
use crate::util::wrap_expression_statement::create_effect_if;

struct LogicalChainItem {
    node: P<Node>,
    expression: Expr,
    statements: Vec<Stmt>,
    /// The operand's value decides more than Luau's `and` and `or` ask: JavaScript goes on at `0`, `""` and `NaN`, or
    /// for `??` it stops at `false`. The last operand decides nothing.
    needs_check: bool,
}

/// How the condition before each following operand is built.
#[derive(Clone, Copy)]
enum Condition {
    /// `&&`: the truthiness checks.
    And,
    /// `||`: `not` the truthiness checks.
    Or,
    /// `??`: `condition == nil`.
    Coalesce,
}

fn build_condition(
    state: &mut TransformState<'_>,
    prereqs: &mut Prereqs,
    condition: Condition,
    condition_id: &Expr,
    node: P<Node>,
) -> Expr {
    match condition {
        Condition::And => create_truthiness_checks(state, prereqs, condition_id.clone(), node),
        Condition::Or => negate_condition(create_truthiness_checks(state, prereqs, condition_id.clone(), node)),
        Condition::Coalesce => create::binary(condition_id.clone(), BinaryOperator::Eq, Expr::Nil),
    }
}

/// `flattenByOperator`: `a && b && c` → `[a, b, c]`.
fn flatten_by_operator(mut node: P<Node>, operator_kind: Kind) -> Vec<P<Node>> {
    let mut result = Vec::new();
    while node.kind() == Kind::BinaryExpression && node.as_binary_expression().operator_token.kind() == operator_kind {
        let binary = node.as_binary_expression();
        result.push(binary.right());
        node = binary.left;
    }
    result.push(node);
    result.reverse();
    result
}

/// `getLogicalChain`: each operand transformed with its own prerequisites (the operands as
/// `flattenByOperator` gives them).
fn get_logical_chain(
    state: &mut TransformState<'_>,
    nodes: Vec<P<Node>>,
    condition: Condition,
) -> Vec<LogicalChainItem> {
    let count = nodes.len();
    let mut chain: Vec<_> = nodes
        .into_iter()
        .enumerate()
        .map(|(index, node)| {
            let t = state.get_type(node);
            let mut expression_prereqs = Prereqs::new();
            let expression = transform_expression(state, &mut expression_prereqs, node);
            let needs_check = index < count - 1
                && match condition {
                    Condition::And | Condition::Or => will_create_truthiness_checks(state, t),
                    // rbxts-rs: roblox-ts asks for the checks of `&&` and `||` here, so `count ?? 1` took four lines
                    Condition::Coalesce => can_be_false(state, t),
                };
            LogicalChainItem { node, expression, statements: expression_prereqs.statements, needs_check }
        })
        .collect();
    // rbxts-rs: `isOpen ?? false` is `isOpen or false`, also where it is `false`
    if matches!(condition, Condition::Coalesce)
        && let [.., before, last] = &mut chain[..]
        && last.expression == Expr::False
    {
        before.needs_check = false;
    }
    chain
}

/// `buildLogicalChainPrereqs`: `local condition = a; if <condition> then condition = b; if … end end`.
fn build_logical_chain_prereqs(
    state: &mut TransformState<'_>,
    prereqs: &mut Prereqs,
    chain: &mut Vec<LogicalChainItem>,
    condition_id: &Expr,
    condition: Condition,
    index: usize,
) {
    let statements = std::mem::take(&mut chain[index].statements);
    prereqs.push_list(statements);
    let expression = std::mem::replace(&mut chain[index].expression, Expr::None);
    if index == 0 {
        let id = crate::classes::prereqs::as_any_identifier(condition_id.clone());
        prereqs.push(create::local(id, Some(expression)));
    } else {
        prereqs.push(create::assignment(condition_id.clone(), AssignmentOperator::Assign, expression));
    }
    if index + 1 < chain.len() {
        let node = chain[index].node;
        let condition_exp = build_condition(state, prereqs, condition, condition_id, node);
        let mut branch_prereqs = Prereqs::new();
        build_logical_chain_prereqs(state, &mut branch_prereqs, chain, condition_id, condition, index + 1);
        prereqs.push(create::if_stmt(condition_exp, branch_prereqs.statements, ElseBody::default()));
    }
}

/// `mergeInlineExpressions`: neighbouring items that need no statements and no check become one `a and b` item.
///
/// rbxts-rs: the first one can have statements, since it is always evaluated.
fn merge_inline_expressions(chain: &mut Vec<LogicalChainItem>, binary_operator: BinaryOperator) {
    let mut i = 0;
    while i < chain.len() {
        if !chain[i].needs_check && (i == 0 || chain[i].statements.is_empty()) {
            let mut exps = vec![std::mem::replace(&mut chain[i].expression, Expr::None)];
            let j = i + 1;
            while j < chain.len() && !chain[j].needs_check && chain[j].statements.is_empty() {
                exps.push(chain.remove(j).expression);
            }
            chain[i].expression = binary_expression_chain(exps, binary_operator);
        }
        i += 1;
    }
}

/// rbxts-rs: the chain as one expression with one `if` in it: `if name ~= "" and name then name else "none"`. The one
/// operand with a check is used twice, so it is the first, which can have a local, or a variable. A second check would
/// be an `if` inside of the first, which is easier to read as statements.
fn build_if_expression(
    state: &mut TransformState<'_>,
    prereqs: &mut Prereqs,
    chain: &mut Vec<LogicalChainItem>,
    luau_operator: BinaryOperator,
    condition: Condition,
) -> Option<Expr> {
    let is_inline = chain.iter().skip(1).all(|item| item.statements.is_empty());
    let checked = chain.iter().position(|item| item.needs_check)?;
    let is_only_check = chain.iter().skip(checked + 1).all(|item| !item.needs_check);
    if !is_inline || !is_only_check || !(checked == 0 || chain[checked].expression.is_any_identifier()) {
        return None;
    }

    let mut chain = std::mem::take(chain).into_iter();
    let before: Vec<_> = chain.by_ref().take(checked).collect();
    let item = chain.next().expect("the operand with the check");
    let mut expressions = Vec::new();
    for item in before {
        prereqs.push_list(item.statements);
        expressions.push(item.expression);
    }
    prereqs.push_list(item.statements);
    let rest = binary_expression_chain(chain.map(|item| item.expression).collect(), luau_operator);
    expressions.push(match condition {
        Condition::And | Condition::Or => {
            let (is_truthy, value) = create_checks_and_value(state, prereqs, item.expression, item.node, "condition");
            if luau_operator == BinaryOperator::And {
                create::if_expr(is_truthy, rest, value)
            } else {
                create::if_expr(is_truthy, value, rest)
            }
        }
        Condition::Coalesce => {
            let value = prereqs.push_to_var_if_complex(item.expression, "condition");
            create::if_expr(create::binary(value.clone(), BinaryOperator::Eq, Expr::Nil), rest, value)
        }
    });
    Some(binary_expression_chain(expressions, luau_operator))
}

/// `transformLogical`
pub fn transform_logical(state: &mut TransformState<'_>, prereqs: &mut Prereqs, node: P<Node>) -> Expr {
    let operator = node.as_binary_expression().operator_token.kind();
    let operands = flatten_by_operator(node, operator);
    transform_logical_operands(state, prereqs, operator, operands)
}

/// `transformLogical` on operands already flattened (`a && b && c` is `[a, b, c]`).
pub fn transform_logical_operands(
    state: &mut TransformState<'_>,
    prereqs: &mut Prereqs,
    operator: Kind,
    operands: Vec<P<Node>>,
) -> Expr {
    let (luau_operator, condition) = match operator {
        Kind::AmpersandAmpersandToken => (BinaryOperator::And, Condition::And),
        Kind::BarBarToken => (BinaryOperator::Or, Condition::Or),
        Kind::QuestionQuestionToken => (BinaryOperator::Or, Condition::Coalesce),
        other => panic!("Operator not implemented: {other:?}"),
    };
    let mut chain = get_logical_chain(state, operands, condition);
    merge_inline_expressions(&mut chain, luau_operator);

    // no temp variable needed
    if chain.len() == 1 {
        let item = chain.pop().expect("one item");
        prereqs.push_list(item.statements);
        return item.expression;
    }
    if let Some(expression) = build_if_expression(state, prereqs, &mut chain, luau_operator, condition) {
        return expression;
    }

    let condition_id = temp_id_expr("condition");
    build_logical_chain_prereqs(state, prereqs, &mut chain, &condition_id, condition, 0);
    condition_id
}

/// rbxts-rs: `a && b()` whose value is unused, as `if a then b() end`. roblox-ts stores the value: `local _ = a and b()`.
pub fn transform_logical_statement(
    state: &mut TransformState<'_>,
    prereqs: &mut Prereqs,
    operator: Kind,
    left: P<Node>,
    right: P<Node>,
) -> Expr {
    let condition = match operator {
        Kind::AmpersandAmpersandToken => transform_condition(state, prereqs, left),
        Kind::BarBarToken => negate_condition(transform_condition(state, prereqs, left)),
        _ => create::binary(transform_expression(state, prereqs, left), BinaryOperator::Eq, Expr::Nil),
    };
    let statements = transform_expression_statement_inner(state, right);
    prereqs.push_list(create_effect_if(condition, statements, Vec::new()));
    Expr::None
}

/// `flattenByOperator` for a public caller: `a && b && c` → `[a, b, c]`.
pub fn flatten_logical_operands(node: P<Node>, operator_kind: Kind) -> Vec<P<Node>> {
    flatten_by_operator(node, operator_kind)
}
