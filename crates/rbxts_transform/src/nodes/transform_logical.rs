//! `nodes/transformLogical.ts`: `&&`, `||` and `??` chains.

use rbxts_luau::{AssignmentOperator, BinaryOperator, ElseBody, Expr, Stmt, UnaryOperator, create};
use tsrs_ast::{Kind, Node};
use tsrs_checker::{Type, TypeFlags};
use tsrs_core::P;

use crate::classes::prereqs::{Prereqs, temp_id_expr};
use crate::classes::transform_state::TransformState;
use crate::nodes::expressions::transform_expression::transform_expression;
use crate::util::create_truthiness_checks::{create_truthiness_checks, will_create_truthiness_checks};
use crate::util::expression_chain::binary_expression_chain;
use crate::util::symbols::is_used_as_statement;
use crate::util::types::{is_boolean_literal_type, is_possibly_type};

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
        Condition::Or => {
            create::unary(UnaryOperator::Not, create_truthiness_checks(state, prereqs, condition_id.clone(), node))
        }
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

/// rbxts-rs: whether a value of the type can be `false`, at which `??` stops and Luau's `or` goes on. That includes a
/// type that says too little, such as `unknown`, `defined` and an interface without members.
fn can_be_false(state: &mut TransformState<'_>, t: P<Type>) -> bool {
    if t.flags().intersects(TypeFlags::UnionOrIntersection) {
        return t.types().iter().any(|&t| can_be_false(state, t));
    }
    // `Exclude<T, string>` has a constraint that doesn't say what else `T` can be
    if t.flags().intersects(TypeFlags::Conditional | TypeFlags::Substitution) {
        return true;
    }
    let false_type = state.checker.get_false_type();
    is_possibly_type(state, t, &[&is_boolean_literal_type(false)])
        || state.checker.is_type_assignable_to_exported(false_type, t)
}

/// `getLogicalChain`: each operand transformed with its own prerequisites (the operands as
/// `flattenByOperator` gives them).
fn get_logical_chain(
    state: &mut TransformState<'_>,
    nodes: Vec<P<Node>>,
    condition: Condition,
) -> Vec<LogicalChainItem> {
    let count = nodes.len();
    nodes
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
        .collect()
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
    let value = prereqs.push_to_var_if_complex(item.expression, "condition");
    let rest = binary_expression_chain(chain.map(|item| item.expression).collect(), luau_operator);
    expressions.push(match condition {
        Condition::And => {
            let is_truthy = create_truthiness_checks(state, prereqs, value.clone(), item.node);
            create::if_expr(is_truthy, rest, value)
        }
        Condition::Or => {
            let is_truthy = create_truthiness_checks(state, prereqs, value.clone(), item.node);
            create::if_expr(is_truthy, value, rest)
        }
        Condition::Coalesce => {
            create::if_expr(create::binary(value.clone(), BinaryOperator::Eq, Expr::Nil), rest, value)
        }
    });
    Some(binary_expression_chain(expressions, luau_operator))
}

/// `transformLogical`
pub fn transform_logical(state: &mut TransformState<'_>, prereqs: &mut Prereqs, node: P<Node>) -> Expr {
    let operator = node.as_binary_expression().operator_token.kind();
    let operands = flatten_by_operator(node, operator);
    transform_logical_operands(state, prereqs, operator, operands, is_used_as_statement(node))
}

/// `transformLogical` on operands already flattened (`a && b && c` is `[a, b, c]`).
pub fn transform_logical_operands(
    state: &mut TransformState<'_>,
    prereqs: &mut Prereqs,
    operator: Kind,
    operands: Vec<P<Node>>,
    used_as_statement: bool,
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
    if !used_as_statement
        && let Some(expression) = build_if_expression(state, prereqs, &mut chain, luau_operator, condition)
    {
        return expression;
    }

    let condition_id = temp_id_expr("condition");
    build_logical_chain_prereqs(state, prereqs, &mut chain, &condition_id, condition, 0);
    condition_id
}

/// `flattenByOperator` for a public caller: `a && b && c` → `[a, b, c]`.
pub fn flatten_logical_operands(node: P<Node>, operator_kind: Kind) -> Vec<P<Node>> {
    flatten_by_operator(node, operator_kind)
}
