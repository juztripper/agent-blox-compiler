//! `nodes/statements/transformSwitchStatement.ts`: an `if … elseif … else` where no clause runs into the next one
//! (rbxts-rs), otherwise a `repeat … until true` block of `if` statements, with a flag for fallthrough.

use rbxts_luau::{
    AssignmentOperator, BinaryOperator, ElseBody, Expr, IfStatement, Stmt, TemporaryIdentifier, UnaryOperator, create,
};
use tsrs_ast::{Kind, Node, SymbolFlags};
use tsrs_core::P;

use crate::classes::prereqs::{Prereqs, temp_id};
use crate::classes::transform_state::TransformState;
use crate::nodes::expressions::transform_expression::transform_expression;
use crate::nodes::statements::transform_continue_statement::create_continue;
use crate::nodes::transform_statement_list::{transform_body, transform_ordered_statements, transform_statement_list};
use crate::plugins::live::{Extra, LiveFrame};
use crate::util::create_hoist_declaration::create_hoist_declaration;
use crate::util::expression_might_mutate::expression_might_mutate;
use crate::util::function_order::order_case_functions;
use crate::util::symbols::get_statements;
use crate::util::traversal::skip_downwards;
use crate::util::types::{is_boolean_type, is_definitely_type};

fn can_compare_identifier_directly(state: &mut TransformState<'_>, node: P<Node>, expression: &Expr) -> bool {
    let switch = node.as_switch_statement();
    let identifier = skip_downwards(switch.expression);
    if identifier.kind() != Kind::Identifier || !matches!(expression, Expr::Identifier(_)) {
        return false;
    }

    // declarations shared by case bodies can be hoisted ahead of their comparisons
    let resolved = state.checker.resolve_name_exported(identifier.text(), switch.case_block, SymbolFlags::Value, false);
    if resolved != state.checker.get_symbol_at_location_exported(identifier) {
        return false;
    }

    // simple labels cannot mutate the operand, and fallthrough skips later comparisons
    switch
        .case_block
        .as_case_block()
        .clauses
        .nodes()
        .iter()
        .all(|clause| clause.kind() == Kind::DefaultClause || clause.expression().is_some_and(is_simple_label))
}

/// A label that runs nothing and needs no statements before it: a literal, a name, or a name's property (`Enum.A.B`).
///
/// rbxts-rs: roblox-ts knows only literals here, and copies the operand of a switch over an enum.
fn is_simple_label(label: P<Node>) -> bool {
    let label = skip_downwards(label);
    match label.kind() {
        Kind::NumericLiteral | Kind::TrueKeyword | Kind::FalseKeyword | Kind::Identifier => true,
        Kind::PropertyAccessExpression => {
            label.as_property_access_expression().question_dot_token().is_none()
                && label.expression().is_some_and(is_simple_label)
        }
        Kind::PrefixUnaryExpression => {
            let unary = label.as_prefix_unary_expression();
            unary.operator == Kind::MinusToken && unary.operand.kind() == Kind::NumericLiteral
        }
        _ => tsrs_ast::is_string_literal_like(label),
    }
}

/// A clause and the clauses without statements above it, which share its body.
struct ClauseGroup {
    labels: Vec<P<Node>>,
    is_default: bool,
    clause: P<Node>,
}

/// The clause's block, when that is all it has.
fn only_block(clause: P<Node>) -> Option<P<Node>> {
    let mut statements = clause.statements().iter().copied().filter(|s| s.kind() != Kind::EmptyStatement);
    match (statements.next(), statements.next()) {
        (Some(block), None) if block.kind() == Kind::Block => Some(block),
        _ => None,
    }
}

fn is_unlabeled_break(node: P<Node>) -> bool {
    node.kind() == Kind::BreakStatement && node.as_break_statement().label().is_none()
}

/// Control doesn't get past the statement, as far as that is easy to see. In a switch, `break` counts too.
fn never_completes(statement: P<Node>) -> bool {
    match statement.kind() {
        Kind::ReturnStatement | Kind::ThrowStatement | Kind::ContinueStatement | Kind::BreakStatement => true,
        Kind::Block => statement.statements().iter().copied().any(never_completes),
        Kind::IfStatement => {
            let statement = statement.as_if_statement();
            never_completes(statement.then_statement) && statement.else_statement().is_some_and(never_completes)
        }
        _ => false,
    }
}

/// A `break` in `node` leaves the switch around it.
fn breaks_switch_around(node: P<Node>) -> bool {
    match node.kind() {
        Kind::SwitchStatement => false,
        _ if tsrs_ast::is_function_like(node) || tsrs_ast::is_iteration_statement(node, false) => false,
        _ => is_unlabeled_break(node) || node.for_each_child(&mut breaks_switch_around),
    }
}

/// Collects the `break`s of a clause's statements that nothing follows, so leaving them out changes nothing. `false` if
/// one stands anywhere else.
fn collect_last_breaks(statements: &[P<Node>], breaks: &mut Vec<P<Node>>) -> bool {
    let is_code = |s: &P<Node>| {
        !matches!(
            s.kind(),
            Kind::EmptyStatement | Kind::FunctionDeclaration | Kind::InterfaceDeclaration | Kind::TypeAliasDeclaration
        )
    };
    let Some(last) = statements.iter().rposition(is_code) else { return true };
    if statements[..last].iter().copied().any(breaks_switch_around) {
        return false;
    }
    let last = statements[last];
    match last.kind() {
        Kind::BreakStatement if is_unlabeled_break(last) => {
            breaks.push(last);
            true
        }
        Kind::Block => collect_last_breaks(last.statements(), breaks),
        Kind::IfStatement => {
            let statement = last.as_if_statement();
            collect_last_breaks(&get_statements(statement.then_statement), breaks)
                && statement.else_statement().is_none_or(|s| collect_last_breaks(&get_statements(s), breaks))
        }
        _ => !breaks_switch_around(last),
    }
}

/// Luau reads an `elseif` as an `if` inside the one before it, and limits how deep they go.
const MAX_ELSEIFS: usize = 200;

/// The clauses of a switch that can be an `if … elseif … else`, and its `break`s, which are left out. Not one where
/// - a clause runs into the next one, or a `break` stands before other statements of its clause;
/// - only a `default` is there, or one that shares its clause with a label and is in the middle, or whose label may do
///   something.
fn plan_if_chain(switch: P<Node>) -> Option<(Vec<ClauseGroup>, Vec<P<Node>>)> {
    let mut groups = Vec::new();
    let mut breaks = Vec::new();
    let (mut labels, mut is_default) = (Vec::new(), false);
    let clauses = switch.as_switch_statement().case_block.as_case_block().clauses.nodes();
    for (i, &clause) in clauses.iter().enumerate() {
        let is_last = i + 1 == clauses.len();
        if clause.kind() == Kind::DefaultClause {
            is_default = true;
        } else {
            labels.extend(clause.expression());
        }
        if clause.statements().is_empty() && !is_last {
            continue;
        }
        let statements = only_block(clause).unwrap_or(clause).statements();
        if !(is_last || statements.iter().copied().any(never_completes))
            || !collect_last_breaks(statements, &mut breaks)
            || (is_default && !labels.is_empty() && !(is_last && labels.iter().copied().all(is_simple_label)))
        {
            return None;
        }
        groups.push(ClauseGroup { labels: std::mem::take(&mut labels), is_default, clause });
        is_default = false;
    }
    let has_condition = groups.iter().any(|group| !group.is_default);
    (has_condition && groups.len() <= MAX_ELSEIFS).then_some((groups, breaks))
}

/// ```lua
/// if x == "a" then
///     -- the first clause
/// elseif x == "b" or x == "c" then
///     -- the second
/// else
///     -- the default, wherever it stands
/// end
/// ```
///
/// A label that needs statements of its own puts the rest into the `else`, after them. What the clauses share, functions
/// and variables, goes before the `if`, in a block with it.
fn transform_if_chain(
    state: &mut TransformState<'_>,
    switch: P<Node>,
    expression: &Expr,
    groups: Vec<ClauseGroup>,
) -> Vec<Stmt> {
    let case_functions = order_case_functions(state, switch.as_switch_statement().case_block);
    let functions = transform_ordered_statements(state, None, &case_functions, None);
    let functions_live = crate::plugins::live::push(state, || LiveFrame::block(&functions));

    // the default runs after every test, so it is transformed after them
    let mut order: Vec<usize> = (0..groups.len()).collect();
    order.sort_by_key(|&i| groups[i].is_default);

    let mut shared = Vec::new();
    let mut tests: Vec<Option<(Vec<Stmt>, Expr)>> = groups.iter().map(|_| None).collect();
    let mut bodies: Vec<ClauseBody> = groups.iter().map(|_| ClauseBody::default()).collect();
    for i in order {
        let group = &groups[i];
        if !group.is_default {
            tests[i] = Some(transform_labels(state, &group.labels, expression));
        }
        let live = crate::plugins::live::push(state, || {
            let before = tests.iter().flatten().flat_map(|(prereqs, _)| prereqs);
            LiveFrame::block(&before.cloned().collect::<Vec<_>>())
        });
        bodies[i] = transform_clause_body(state, group.clause);
        crate::plugins::live::pop(state, live);
        shared.extend(create_hoist_declaration(state, group.clause));
    }
    crate::plugins::live::pop(state, functions_live);

    for i in (1..bodies.len()).rev() {
        if bodies[i - 1].runs_into_next {
            let next = create::do_stmt(bodies[i].statements.clone());
            bodies[i - 1].statements.push(next);
        }
    }

    // from the last test to the first
    let mut rest: Vec<Stmt> = Vec::new();
    let mut chain: Option<IfStatement> = None;
    let mut clauses = Vec::new();
    for (test, body) in tests.into_iter().zip(bodies) {
        match test {
            Some(test) => clauses.push((test, body.statements)),
            None => rest = body.statements,
        }
    }
    for ((prereqs, condition), statements) in clauses.into_iter().rev() {
        let else_body = match chain.take() {
            Some(next) if rest.is_empty() => ElseBody::If(Box::new(next)),
            Some(next) => {
                rest.push(Stmt::If(Box::new(next)));
                ElseBody::Block(rest)
            }
            None => ElseBody::Block(rest),
        };
        chain = Some(IfStatement { condition, statements, else_body });
        rest = prereqs;
    }

    let mut statements = rest;
    statements.push(Stmt::If(Box::new(chain.expect("the switch has a label"))));
    if shared.is_empty() && functions.is_empty() {
        return statements;
    }
    shared.extend(functions);
    shared.extend(statements);
    vec![create::do_stmt(shared)]
}

/// Whether the switch gets to a clause of an `if` chain by one of its labels, and the statements that needs first.
///
/// ```lua
/// local _matches = x == 1
/// if not _matches then
///     -- what the second label needs
///     _matches = x == _label
/// end
/// ```
fn transform_labels(state: &mut TransformState<'_>, labels: &[P<Node>], expression: &Expr) -> (Vec<Stmt>, Expr) {
    // (never set: no clause runs into another)
    let fall_through_flag_id = temp_id("fallthrough");
    let mut test: Option<(Vec<Stmt>, Expr)> = None;
    for &label in labels {
        let CaseClauseExpression { condition, prereq_statements } =
            transform_case_clause_expression(state, label, expression, &fall_through_flag_id, false);
        test = Some(match test {
            None => (prereq_statements, condition),
            Some((prereqs, first)) if prereq_statements.is_empty() => {
                (prereqs, create::binary(first, BinaryOperator::Or, condition))
            }
            Some((mut prereqs, first)) => {
                let matches = if let Expr::TemporaryIdentifier(_) = first {
                    first
                } else {
                    let id = temp_id("matches");
                    prereqs.push(create::local(id.clone(), Some(first)));
                    id.into()
                };
                let mut second = prereq_statements;
                second.push(create::assignment(matches.clone(), AssignmentOperator::Assign, condition));
                prereqs.push(create::if_stmt(
                    create::unary(UnaryOperator::Not, matches.clone()),
                    second,
                    ElseBody::default(),
                ));
                (prereqs, matches)
            }
        });
    }
    test.expect("a clause that isn't the default has a label")
}

#[derive(Default)]
struct ClauseBody {
    statements: Vec<Stmt>,
    /// A plugin replaced the clause's block, and with it the `break` or `return` that ended it.
    runs_into_next: bool,
}

fn transform_clause_body(state: &mut TransformState<'_>, clause: P<Node>) -> ClauseBody {
    let Some(block) = only_block(clause) else {
        let statements = transform_statement_list(state, Some(clause), clause.statements());
        return ClauseBody { statements, runs_into_next: false };
    };
    match crate::plugins::dispatch::claim_statement(state, block) {
        Some(statements) => {
            let runs_into_next = !statements.iter().rev().find(|s| !s.is_comment()).is_some_and(Stmt::is_final);
            ClauseBody { statements, runs_into_next }
        }
        None => ClauseBody {
            statements: transform_statement_list(state, Some(block), block.statements()),
            runs_into_next: false,
        },
    }
}

/// The condition of a case clause, and the statements it needs before it.
struct CaseClauseExpression {
    condition: Expr,
    prereq_statements: Vec<Stmt>,
}

fn transform_case_clause_expression(
    state: &mut TransformState<'_>,
    case_clause_expression: P<Node>,
    switch_expression: &Expr,
    fall_through_flag_id: &TemporaryIdentifier,
    can_fall_through_to: bool,
) -> CaseClauseExpression {
    let mut case_prereqs = Prereqs::new();
    let label = transform_expression(state, &mut case_prereqs, case_clause_expression);
    let mut prereq_statements = case_prereqs.statements;

    // rbxts-rs: roblox-ts stores a label that could have an effect in `_caseValue` first. The operand is a copy, or can't
    // be changed by a label, so it can be compared in place
    let is_condition = matches!(switch_expression, Expr::True) && {
        let label_type = state.get_type(case_clause_expression);
        is_definitely_type(state, label_type, &[&is_boolean_type])
    };
    let mut condition = if is_condition {
        // switch (true) { case x > 5: … }
        label
    } else {
        create::binary(switch_expression.clone(), BinaryOperator::Eq, label)
    };

    if can_fall_through_to {
        let fall_through_flag = Expr::TemporaryIdentifier(fall_through_flag_id.clone());
        if !prereq_statements.is_empty() {
            let no_fall_through_condition = create::unary(UnaryOperator::Not, fall_through_flag.clone());
            prereq_statements.push(create::assignment(
                fall_through_flag.clone(),
                AssignmentOperator::Assign,
                condition,
            ));
            prereq_statements =
                vec![create::if_stmt(no_fall_through_condition, prereq_statements, ElseBody::default())];
            condition = fall_through_flag;
        } else {
            condition = create::binary(fall_through_flag, BinaryOperator::Or, condition);
        }
    }

    CaseClauseExpression { condition, prereq_statements }
}

/// A transformed case clause.
struct CaseClause {
    can_fall_through_from: bool,
    prereqs: Vec<Stmt>,
    clause_statements: Vec<Stmt>,
}

fn transform_case_clause(
    state: &mut TransformState<'_>,
    node: P<Node>,
    switch_expression: &Expr,
    fall_through_flag_id: &TemporaryIdentifier,
    can_fall_through_to: bool,
    should_update_fall_through_flag: bool,
) -> CaseClause {
    let CaseClauseExpression { condition, prereq_statements } = transform_case_clause_expression(
        state,
        node.expression().expect("a case clause has an expression"),
        switch_expression,
        fall_through_flag_id,
        can_fall_through_to,
    );

    // rbxts-rs: the body sees the clause's prerequisites, for plugins (`live_before_statement`)
    let live = crate::plugins::live::push(state, || LiveFrame::block(&prereq_statements));
    let (clause_statements, can_fall_through_from) =
        transform_case_clause_body(state, node, condition, fall_through_flag_id, should_update_fall_through_flag);
    crate::plugins::live::pop(state, live);
    CaseClause { can_fall_through_from, prereqs: prereq_statements, clause_statements }
}

/// A case clause's body (or, rbxts-rs, a default clause's) as `if condition then … end`, after its hoisted
/// declarations, and whether control can fall through from it.
fn transform_case_clause_body(
    state: &mut TransformState<'_>,
    node: P<Node>,
    condition: Expr,
    fall_through_flag_id: &TemporaryIdentifier,
    should_update_fall_through_flag: bool,
) -> (Vec<Stmt>, bool) {
    // rbxts-rs: the clause's shared variables are declared before its `if`, for plugins (`live_before_statement`)
    let live = crate::plugins::live::push(state, || LiveFrame::with_extra(&[], Extra::CaseHoists(node)));
    let mut statements = match only_block(node) {
        Some(block) => transform_body(state, block),
        None => transform_statement_list(state, Some(node), node.statements()),
    };
    crate::plugins::live::pop(state, live);

    let can_fall_through_from = statements.last().is_none_or(|last| !last.is_final());
    if can_fall_through_from && should_update_fall_through_flag {
        statements.push(create::assignment(
            Expr::TemporaryIdentifier(fall_through_flag_id.clone()),
            AssignmentOperator::Assign,
            Expr::True,
        ));
    }

    let mut clause_statements = Vec::new();
    if let Some(hoist_declaration) = create_hoist_declaration(state, node) {
        clause_statements.push(hoist_declaration);
    }
    clause_statements.push(create::if_stmt(condition, statements, ElseBody::default()));
    (clause_statements, can_fall_through_from)
}

/// rbxts-rs: fixes roblox-ts dropping every case after a `default` that is not the last clause (it lowers the default
/// as the end of the switch). JavaScript tests every case before it runs the default, and a default in the middle
/// falls through into the cases after it. The clauses before the default are lowered as roblox-ts lowers them; at
/// the default, unless control fell into it, the later cases are tested in order and the one that matched is kept in
/// `_case`; the default runs when none did, and each later case runs when it matched or control falls into it. The
/// default's variables that other clauses use are declared before its `if`, as a case clause's are
/// (`check_variable_hoist::is_middle_default`). `statements` go first.
fn transform_switch_middle_default(
    state: &mut TransformState<'_>,
    expression: &Expr,
    clauses: &[P<Node>],
    default_index: usize,
    mut statements: Vec<Stmt>,
) -> Vec<Stmt> {
    let fall_through_flag_id = temp_id("fallthrough");
    let fall_through_flag = Expr::TemporaryIdentifier(fall_through_flag_id.clone());
    let case_id = temp_id("case");
    let matched_case = Expr::TemporaryIdentifier(case_id.clone());
    let mut is_fall_through_flag_needed = false;

    // the clauses before the default, each setting the flag when control can fall through to the next
    let mut can_fall_through_to = false;
    for &case_clause_node in &clauses[..default_index] {
        let live = crate::plugins::live::push(state, || LiveFrame::block(&statements));
        let CaseClause { can_fall_through_from, prereqs, clause_statements } = transform_case_clause(
            state,
            case_clause_node,
            expression,
            &fall_through_flag_id,
            can_fall_through_to,
            true,
        );
        crate::plugins::live::pop(state, live);
        statements.extend(prereqs);
        statements.extend(clause_statements);
        can_fall_through_to = can_fall_through_from;
        is_fall_through_flag_needed |= can_fall_through_from;
    }

    // which later case matches: `if x == a then _case = 1 elseif x == b then _case = 2 end`, a case with
    // prerequisites in the `else` block before its test
    let later = &clauses[default_index + 1..];
    let tests: Vec<CaseClauseExpression> = later
        .iter()
        .map(|clause| {
            let case_expression = clause.expression().expect("a case clause has an expression");
            transform_case_clause_expression(state, case_expression, expression, &fall_through_flag_id, false)
        })
        .collect();
    let mut chain: Option<(Vec<Stmt>, IfStatement)> = None;
    for (i, CaseClauseExpression { condition, prereq_statements }) in tests.into_iter().enumerate().rev() {
        let else_body = match chain.take() {
            None => ElseBody::default(),
            Some((prereqs, next)) if prereqs.is_empty() => ElseBody::If(Box::new(next)),
            Some((mut prereqs, next)) => {
                prereqs.push(Stmt::If(Box::new(next)));
                ElseBody::Block(prereqs)
            }
        };
        let assign_case = create::assignment(
            matched_case.clone(),
            AssignmentOperator::Assign,
            create::number(f64::from(u32::try_from(i + 1).expect("a case count"))),
        );
        chain = Some((prereq_statements, IfStatement { condition, statements: vec![assign_case], else_body }));
    }
    statements.push(create::local(case_id, None));
    if let Some((mut tests, first)) = chain {
        tests.push(Stmt::If(Box::new(first)));
        if can_fall_through_to {
            // a case that fell into the default skips the tests (`_case` stays nil)
            tests = vec![create::if_stmt(
                create::unary(UnaryOperator::Not, fall_through_flag.clone()),
                tests,
                ElseBody::default(),
            )];
        }
        statements.extend(tests);
    }

    // the default: when no later case matched (or control fell into it)
    let default_clause = clauses[default_index];
    let live = crate::plugins::live::push(state, || LiveFrame::block(&statements));
    let (default_statements, can_fall_through_from) = transform_case_clause_body(
        state,
        default_clause,
        create::binary(matched_case.clone(), BinaryOperator::Eq, Expr::Nil),
        &fall_through_flag_id,
        true,
    );
    crate::plugins::live::pop(state, live);
    statements.extend(default_statements);
    can_fall_through_to = can_fall_through_from;
    is_fall_through_flag_needed |= can_fall_through_from;

    // the later cases: when matched, or when control falls into them
    for (i, &case_clause_node) in later.iter().enumerate() {
        let mut condition = create::binary(
            matched_case.clone(),
            BinaryOperator::Eq,
            create::number(f64::from(u32::try_from(i + 1).expect("a case count"))),
        );
        if can_fall_through_to {
            condition = create::binary(fall_through_flag.clone(), BinaryOperator::Or, condition);
        }
        let live = crate::plugins::live::push(state, || LiveFrame::block(&statements));
        let (clause_statements, can_fall_through_from) =
            transform_case_clause_body(state, case_clause_node, condition, &fall_through_flag_id, i + 1 < later.len());
        crate::plugins::live::pop(state, live);
        statements.extend(clause_statements);
        can_fall_through_to = can_fall_through_from;
        is_fall_through_flag_needed |= can_fall_through_from && i + 1 < later.len();
    }

    if is_fall_through_flag_needed {
        statements.insert(0, create::local(fall_through_flag_id, Some(Expr::False)));
    }
    statements
}

/// `transformSwitchStatement`
pub fn transform_switch_statement(state: &mut TransformState<'_>, node: P<Node>) -> Vec<Stmt> {
    let mut result = transform_switch_statement_inner(state, node);
    // rbxts-rs: a `continue` inside set this switch's flag and broke out of its block (`create_continue`); continue
    // the loop after the block
    if let Some(flag) = state.switch_continue_flags.remove(&node) {
        let block = result.pop().expect("the switch's block");
        result.push(create::local(flag.clone(), Some(Expr::False)));
        result.push(block);
        let continue_statements = create_continue(state, node);
        result.push(create::if_stmt(Expr::TemporaryIdentifier(flag), continue_statements, ElseBody::default()));
    }
    result
}

/// The prerequisites, then the `repeat … until true` block (last).
fn transform_switch_statement_inner(state: &mut TransformState<'_>, node: P<Node>) -> Vec<Stmt> {
    let switch = node.as_switch_statement();
    let mut prereqs = Prereqs::new();
    let switch_expression = transform_expression(state, &mut prereqs, switch.expression);
    let needs_capture = expression_might_mutate(state, &switch_expression, Some(switch.expression))
        && !can_compare_identifier_directly(state, node, &switch_expression);
    let expression = if needs_capture {
        prereqs.push_to_var(switch_expression, "exp")
    } else {
        prereqs.push_to_var_if_complex(switch_expression, "exp")
    };
    let mut result = prereqs.statements;

    if let Some((groups, breaks)) = plan_if_chain(node) {
        state.if_chain_switches.insert(node);
        state.dropped_breaks.extend(breaks);
        let live = crate::plugins::live::push(state, || LiveFrame::with_extra(&result, Extra::SwitchChain(node)));
        let statements = transform_if_chain(state, node, &expression, groups);
        crate::plugins::live::pop(state, live);
        result.extend(statements);
        return result;
    }

    let fall_through_flag_id = temp_id("fallthrough");
    // rbxts-rs: inside the switch, its prerequisites and flags are live, for plugins (`live_before_statement`)
    let live = crate::plugins::live::push(state, || LiveFrame::with_extra(&result, Extra::Switch(node)));

    let mut is_fall_through_flag_needed = false;

    let case_functions = order_case_functions(state, switch.case_block);
    let mut statements = transform_ordered_statements(state, None, &case_functions, None);
    let mut can_fall_through_to = false;
    let clauses = switch.case_block.as_case_block().clauses.nodes();
    if let Some(default_index) = clauses.iter().position(|clause| clause.kind() == Kind::DefaultClause)
        && default_index + 1 < clauses.len()
    {
        result.push(create::repeat_stmt(
            transform_switch_middle_default(state, &expression, clauses, default_index, statements),
            Expr::True,
        ));
        crate::plugins::live::pop(state, live);
        return result;
    }
    for (i, &case_clause_node) in clauses.iter().enumerate() {
        if case_clause_node.kind() == Kind::CaseClause {
            let should_update_fall_through_flag = i < clauses.len() - 1 && clauses[i + 1].kind() == Kind::CaseClause;
            let clause_live = crate::plugins::live::push(state, || LiveFrame::block(&statements));
            let CaseClause { can_fall_through_from, prereqs, clause_statements } = transform_case_clause(
                state,
                case_clause_node,
                &expression,
                &fall_through_flag_id,
                can_fall_through_to,
                should_update_fall_through_flag,
            );
            crate::plugins::live::pop(state, clause_live);

            statements.extend(prereqs);
            statements.extend(clause_statements);

            can_fall_through_to = can_fall_through_from;

            // the flag is only written when a following case clause can read it; falling into `default` needs none
            is_fall_through_flag_needed |= can_fall_through_from && should_update_fall_through_flag;
        } else {
            let clause_live = crate::plugins::live::push(state, || LiveFrame::block(&statements));
            statements.extend(transform_statement_list(state, Some(case_clause_node), case_clause_node.statements()));
            crate::plugins::live::pop(state, clause_live);
            break;
        }
    }

    if is_fall_through_flag_needed {
        statements.insert(0, create::local(fall_through_flag_id, Some(Expr::False)));
    }

    crate::plugins::live::pop(state, live);
    result.push(create::repeat_stmt(statements, Expr::True));
    result
}

/// rbxts-rs: whether control can fall through from a clause (`can_fall_through_from`), foreseen from its statements
/// for plugins (`live_before_statement`): unless one of them (or of its only block) is a `return`, `break` or
/// `continue`, whose Luau ends the clause's (roblox-ts lowers nothing after it).
fn clause_can_fall_through(clause: P<Node>) -> bool {
    !only_block(clause)
        .unwrap_or(clause)
        .statements()
        .iter()
        .any(|s| matches!(s.kind(), Kind::ReturnStatement | Kind::BreakStatement | Kind::ContinueStatement))
}

/// rbxts-rs: whether the switch's block starts with `local _fallthrough = false` (`is_fall_through_flag_needed`),
/// foreseen before its clauses are lowered, for plugins (`live_before_statement`).
pub(crate) fn needs_fallthrough_flag(switch: P<Node>) -> bool {
    let clauses = switch.as_switch_statement().case_block.as_case_block().clauses.nodes();
    match clauses.iter().position(|clause| clause.kind() == Kind::DefaultClause) {
        Some(default_index) if default_index + 1 < clauses.len() => {
            let later = &clauses[default_index + 1..];
            clauses[..=default_index].iter().any(|&clause| clause_can_fall_through(clause))
                || later.iter().enumerate().any(|(i, &clause)| i + 1 < later.len() && clause_can_fall_through(clause))
        }
        _ => clauses
            .windows(2)
            .take_while(|pair| pair[1].kind() == Kind::CaseClause)
            .any(|pair| clause_can_fall_through(pair[0])),
    }
}
