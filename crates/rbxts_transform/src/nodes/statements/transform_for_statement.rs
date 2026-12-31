//! `nodes/statements/transformForStatement.ts`: `for (init; condition; incrementor)` as a numeric `for` loop when
//! `--optimizedLoops` allows it, otherwise as a `while` loop.

use rbxts_luau::{AssignmentOperator, ElseBody, Expr, Stmt, TemporaryIdentifier, UnaryOperator, create};
use tsrs_ast::{Kind, Node, NodeFlags, Symbol};
use tsrs_core::P;

use crate::classes::prereqs::{Prereqs, as_any_identifier, temp_id};
use crate::classes::transform_state::TransformState;
use crate::nodes::expressions::transform_expression::transform_expression;
use crate::nodes::expressions::transform_identifier::transform_identifier_defined;
use crate::nodes::statements::transform_expression_statement::transform_expression_statement_inner;
use crate::nodes::statements::transform_variable_statement::{is_var_declaration, transform_variable_declaration};
use crate::nodes::transform_statement_list::transform_body;
use crate::plugins::live::LiveFrame;
use crate::shared::diagnostics::errors;
use crate::util::create_truthiness_checks::create_truthiness_checks;
use crate::util::fold::negate;
use crate::util::get_constant_integer::get_constant_integer;
use crate::util::get_declared_variables::get_declared_variables;
use crate::util::get_literal_number_value::get_literal_number_value;
use crate::util::offset::offset;
use crate::util::symbols::check_unvalidated_loop_name;
use crate::util::traversal::{get_ancestor, is_ancestor_of, skip_downwards, source_file_of};

/// `ts.FindAllReferences.Core.eachSymbolReferenceInFile(definition, …, searchContainer)`: the references to the
/// definition's symbol inside `container`, besides the definition itself.
///
/// rbxts-rs: through the checker's in-file reference search, as in `checkVariableHoist`.
fn symbol_references_in(state: &mut TransformState<'_>, definition: P<Node>, container: P<Node>) -> Vec<P<Node>> {
    let Some(symbol) = state.checker.get_symbol_at_location_exported(definition) else { return Vec::new() };
    let file = source_file_of(definition);
    state
        .checker
        .get_references_to_symbol_in_file(file, symbol)
        .into_iter()
        .filter(|&token| token != definition && is_ancestor_of(container, token))
        .collect()
}

fn is_function_like(node: P<Node>) -> bool {
    tsrs_ast::is_function_like(Some(node))
}

/// `isIdWriteOrAsyncRead`: the variable is written outside the incrementor, or read from a function in the loop.
fn is_id_write_or_async_read(state: &mut TransformState<'_>, for_statement: P<Node>, id: P<Node>) -> bool {
    let incrementor = for_statement.as_for_statement().incrementor;
    symbol_references_in(state, id, for_statement).into_iter().any(|token| {
        // write
        if tsrs_ast::is_write_access(token) && incrementor.is_none_or(|i| !is_ancestor_of(i, token)) {
            return true;
        }

        // async read
        let ancestor = get_ancestor(token, |v| v == for_statement || is_function_like(v));
        ancestor.is_some_and(|a| a != for_statement)
    })
}

fn symbol_of(state: &mut TransformState<'_>, id: P<Node>) -> P<Symbol> {
    state.checker.get_symbol_at_location_exported(id).expect("a declared variable has a symbol")
}

/// `transformLoopVariables`: declares the loop's variables. Closures need a fresh local for each iteration, so a
/// temporary outside the `while` loop carries the value from one iteration to the next.
fn transform_loop_variables(
    state: &mut TransformState<'_>,
    node: P<Node>,
    initializer: P<Node>,
    while_statements: &mut Vec<Stmt>,
) -> Vec<Stmt> {
    if is_var_declaration(initializer) {
        state.add_diagnostic(errors::no_var(node));
    }

    struct LoopVariable {
        id: P<Node>,
        symbol: P<Symbol>,
        carried_id: TemporaryIdentifier,
        /// The initial value, when the initializer refers to the variable: those references must keep the initial
        /// binding instead of observing later iterations.
        copy_id: Option<TemporaryIdentifier>,
    }
    let mut loop_variables = Vec::new();
    for id in get_declared_variables(initializer) {
        if !is_id_write_or_async_read(state, node, id) {
            continue;
        }
        let symbol = symbol_of(state, id);
        let carried_id = temp_id(id.text());
        let copy_id =
            (!symbol_references_in(state, id, initializer).is_empty()).then(|| temp_id(format!("{}Copy", id.text())));
        state.symbol_to_id_map.insert(symbol, copy_id.as_ref().unwrap_or(&carried_id).clone());
        loop_variables.push(LoopVariable { id, symbol, carried_id, copy_id });
    }

    let mut statements = Vec::new();
    for &declaration in initializer.as_variable_declaration_list().declarations.nodes() {
        statements.extend(transform_variable_declaration(state, declaration));
    }

    let mut finalizers = Vec::new();
    for LoopVariable { id, symbol, carried_id, copy_id } in loop_variables {
        if let Some(copy_id) = copy_id {
            // local _i = _iCopy
            statements.push(create::local(carried_id.clone(), Some(copy_id.into())));
        }

        state.symbol_to_id_map.remove(&symbol);
        let real_id = transform_identifier_defined(state, id);

        // local i = _i
        while_statements.push(create::local(as_any_identifier(real_id.clone()), Some(carried_id.clone().into())));

        // _i = i
        finalizers.push(create::assignment(carried_id.into(), AssignmentOperator::Assign, real_id));
    }
    state.loop_finalizers.insert(node, finalizers);

    statements
}

/// `transformForStatementFallback`
fn transform_for_statement_fallback(state: &mut TransformState<'_>, node: P<Node>) -> Vec<Stmt> {
    let for_statement = node.as_for_statement();
    let (initializer, condition, incrementor, statement) =
        (for_statement.initializer, for_statement.condition, for_statement.incrementor, for_statement.statement());

    let mut result = Vec::new();
    let mut while_statements = Vec::new();

    if let Some(initializer) = initializer {
        result.extend(if initializer.kind() == Kind::VariableDeclarationList {
            transform_loop_variables(state, node, initializer, &mut while_statements)
        } else {
            transform_expression_statement_inner(state, initializer)
        });
    }

    if let Some(incrementor) = incrementor {
        let should_increment = temp_id("shouldIncrement");

        // local _shouldIncrement = false
        result.push(create::local(should_increment.clone(), Some(create::bool(false))));

        let incrementor_statements = transform_expression_statement_inner(state, incrementor);

        // if _shouldIncrement then
        // 	[incrementorStatements]
        // else
        // 	_shouldIncrement = true
        // end
        while_statements.push(create::if_stmt(
            Expr::TemporaryIdentifier(should_increment.clone()),
            incrementor_statements,
            ElseBody::Block(vec![create::assignment(
                Expr::TemporaryIdentifier(should_increment),
                AssignmentOperator::Assign,
                create::bool(true),
            )]),
        ));
    }

    let mut condition_prereqs = Prereqs::new();
    let mut condition_exp = match condition {
        Some(condition) => {
            let expression = transform_expression(state, &mut condition_prereqs, condition);
            create_truthiness_checks(state, &mut condition_prereqs, expression, condition)
        }
        None => create::bool(true),
    };

    while_statements.extend(condition_prereqs.statements);

    if !while_statements.is_empty() {
        if condition.is_some() {
            // if not [conditionExp] then
            //	break
            // end
            while_statements.push(create::if_stmt(
                negate(condition_exp),
                vec![create::break_stmt()],
                ElseBody::default(),
            ));
        }
        condition_exp = create::bool(true);
    }

    // rbxts-rs: the body sees the initializer's locals (in the `do` block) and the loop's own, for plugins
    // (`live_before_statement`)
    let live = crate::plugins::live::push(state, || LiveFrame::block(&result));
    let inner = crate::plugins::live::push(state, || LiveFrame::block(&while_statements));
    while_statements.extend(transform_body(state, statement));
    crate::plugins::live::pop(state, inner);
    crate::plugins::live::pop(state, live);

    if let Some(finalizers) = state.loop_finalizers.remove(&node)
        && while_statements.last().is_none_or(|last| !last.is_final())
    {
        while_statements.extend(finalizers);
    }

    result.push(create::while_stmt(condition_exp, while_statements));

    if result.len() == 1 { result } else { vec![create::do_stmt(result)] }
}

/// `isLoopVariable`
fn is_loop_variable(state: &mut TransformState<'_>, expression: P<Node>, symbol: P<Symbol>) -> bool {
    let node = skip_downwards(expression);
    node.kind() == Kind::Identifier && state.checker.get_symbol_at_location_exported(node) == Some(symbol)
}

/// `OptimizedStep`
struct OptimizedStep {
    value: f64,
    expression: Option<P<Node>>,
    negate: bool,
}

/// `getOptimizedIncrementorStep`: a constant step of `i++`, `i--`, `i += n`, `i -= n`, `i = i + n`, `i = n + i` or
/// `i = i - n`.
fn get_optimized_incrementor_step(
    state: &mut TransformState<'_>,
    incrementor: P<Node>,
    id_symbol: P<Symbol>,
) -> Option<OptimizedStep> {
    let incrementor = skip_downwards(incrementor);
    if incrementor.kind() == Kind::BinaryExpression
        && is_loop_variable(state, incrementor.as_binary_expression().left, id_symbol)
    {
        let mut update = incrementor;
        let incrementor_operator = incrementor.as_binary_expression().operator_token.kind();
        if incrementor_operator == Kind::EqualsToken {
            let right = skip_downwards(incrementor.as_binary_expression().right());
            if right.kind() != Kind::BinaryExpression {
                return None;
            }
            update = right;
        } else if incrementor_operator != Kind::PlusEqualsToken && incrementor_operator != Kind::MinusEqualsToken {
            return None;
        }

        let update = update.as_binary_expression();
        let operator = update.operator_token.kind();
        let negate = match operator {
            Kind::PlusToken | Kind::PlusEqualsToken => false,
            Kind::MinusToken | Kind::MinusEqualsToken => true,
            _ => return None,
        };

        let expression = if is_loop_variable(state, update.left, id_symbol) {
            update.right()
        } else if operator == Kind::PlusToken && is_loop_variable(state, update.right(), id_symbol) {
            update.left
        } else {
            return None;
        };

        let value = get_constant_integer(state, expression, true)?;
        return Some(OptimizedStep {
            value: if negate { -value } else { value },
            expression: Some(expression),
            negate,
        });
    }

    let (operand, operator) = match incrementor.kind() {
        Kind::PostfixUnaryExpression => {
            let unary = incrementor.as_postfix_unary_expression();
            (unary.operand, unary.operator)
        }
        Kind::PrefixUnaryExpression => {
            let unary = incrementor.as_prefix_unary_expression();
            (unary.operand, unary.operator)
        }
        _ => return None,
    };
    if !is_loop_variable(state, operand, id_symbol) {
        return None;
    }
    match operator {
        Kind::PlusPlusToken => Some(OptimizedStep { value: 1.0, expression: None, negate: false }),
        Kind::MinusMinusToken => Some(OptimizedStep { value: -1.0, expression: None, negate: false }),
        _ => None,
    }
}

/// The bound of `i < n`, `n >= i` and the like.
struct OptimizedCondition {
    bound: P<Node>,
    ascending: bool,
    inclusive: bool,
}

/// `getOptimizedCondition`
fn get_optimized_condition(
    state: &mut TransformState<'_>,
    condition: P<Node>,
    id_symbol: P<Symbol>,
) -> Option<OptimizedCondition> {
    let condition = skip_downwards(condition);
    if condition.kind() != Kind::BinaryExpression {
        return None;
    }
    let binary = condition.as_binary_expression();
    let (is_less, inclusive) = match binary.operator_token.kind() {
        Kind::LessThanToken => (true, false),
        Kind::LessThanEqualsToken => (true, true),
        Kind::GreaterThanToken => (false, false),
        Kind::GreaterThanEqualsToken => (false, true),
        _ => return None,
    };

    if is_loop_variable(state, binary.left, id_symbol) {
        Some(OptimizedCondition { bound: binary.right(), ascending: is_less, inclusive })
    } else if is_loop_variable(state, binary.right(), id_symbol) {
        Some(OptimizedCondition { bound: binary.left, ascending: !is_less, inclusive })
    } else {
        None
    }
}

/// `isMutatedInBody`
fn is_mutated_in_body(state: &mut TransformState<'_>, identifier: P<Node>, body: P<Node>) -> bool {
    symbol_references_in(state, identifier, body).into_iter().any(tsrs_ast::is_write_access)
}

/// `transformForStatementOptimized`: `for i = start, end, step do`, when the loop variable is a `let` with constant
/// integer start, bound and step, and the body never writes it.
fn transform_for_statement_optimized(state: &mut TransformState<'_>, node: P<Node>) -> Option<Vec<Stmt>> {
    let for_statement = node.as_for_statement();
    let (initializer, condition, incrementor, statement) =
        (for_statement.initializer, for_statement.condition, for_statement.incrementor, for_statement.statement());

    let initializer = initializer?;
    if initializer.kind() != Kind::VariableDeclarationList
        || !initializer.flags().intersects(NodeFlags::Let)
        || initializer.as_variable_declaration_list().declarations.nodes().len() != 1
    {
        return None;
    }

    let declaration = initializer.as_variable_declaration_list().declarations.nodes()[0].as_variable_declaration();
    let dec_name = declaration.name;
    let dec_init = declaration.initializer()?;
    if dec_name.kind() != Kind::Identifier {
        return None;
    }

    let id_symbol = symbol_of(state, dec_name);

    get_constant_integer(state, dec_init, false)?;

    // require a nonzero constant step that updates the declared loop variable

    let increment = get_optimized_incrementor_step(state, incrementor?, id_symbol)?;
    if increment.value == 0.0 {
        return None;
    }

    let OptimizedCondition { bound, ascending, inclusive } = get_optimized_condition(state, condition?, id_symbol)?;
    if ascending != (increment.value > 0.0) {
        return None;
    }

    get_constant_integer(state, bound, false)?;

    if is_mutated_in_body(state, dec_name, statement) {
        return None;
    }

    // commit to the optimization and start transforming..

    // rbxts-rs: roblox-ts only checks the name of a loop that it doesn't optimize
    check_unvalidated_loop_name(state, dec_name);
    let id = as_any_identifier(transform_identifier_defined(state, dec_name));

    let mut start_prereqs = Prereqs::new();
    let start = transform_expression(state, &mut start_prereqs, dec_init);
    assert!(start_prereqs.statements.is_empty(), "a constant loop start has no prerequisites");
    let mut end_prereqs = Prereqs::new();
    let mut end = transform_expression(state, &mut end_prereqs, bound);
    assert!(end_prereqs.statements.is_empty(), "a constant loop bound has no prerequisites");

    let mut step = create::number(increment.value);
    if let Some(step_expression) = increment.expression {
        let mut step_prereqs = Prereqs::new();
        let expression = transform_expression(state, &mut step_prereqs, step_expression);
        assert!(step_prereqs.statements.is_empty(), "a constant loop step has no prerequisites");

        // retain references and arithmetic, but keep the existing compact spelling of literal steps
        if get_literal_number_value(&expression).is_none() {
            step = if increment.negate { create::unary(UnaryOperator::Neg, expression) } else { expression };
        }
    }

    // rbxts-rs: the loop variable and the registers the loop holds, for plugins (`live_before_statement`)
    let live =
        crate::plugins::live::push(state, || LiveFrame::looped(&[], 1, crate::plugins::live::NUMERIC_FOR_HIDDEN));
    let statements = transform_body(state, statement);
    crate::plugins::live::pop(state, live);

    if !inclusive {
        end = offset(end, if ascending { -1.0 } else { 1.0 });
    }

    Some(vec![create::numeric_for(id, start, end, Some(step), statements)])
}

/// `transformForStatement`
pub fn transform_for_statement(state: &mut TransformState<'_>, node: P<Node>) -> Vec<Stmt> {
    if state.services.data.options.optimized_loops
        && let Some(optimized) = transform_for_statement_optimized(state, node)
    {
        return optimized;
    }
    transform_for_statement_fallback(state, node)
}
