//! `nodes/statements/transformTryStatement.ts`: `try` with a `finally` as `TS.try(try, catch, finally)`, whose functions
//! report back how they want to leave (return, break, continue), and `try` with only a `catch` as a `pcall`.

use rbxts_luau::{AnyIdentifier, BinaryOperator, ElseBody, Expr, IfStatement, ReturnStatement, Stmt, create, globals};
use tsrs_ast::{Kind, Node, SymbolFlags};
use tsrs_core::P;

use crate::classes::prereqs::{as_any_identifier, temp_id};
use crate::classes::transform_state::{TransformState, TryUse, TryUses};
use crate::nodes::binding::transform_binding_name::transform_binding_name;
use crate::nodes::statements::transform_continue_statement::create_continue;
use crate::nodes::statements::transform_return_statement::returns_lua_tuple;
use crate::nodes::transform_statement_list::transform_statement_list;
use crate::plugins::live::LiveFrame;
use crate::util::early_exits::{EarlyExits, always_exits};
use crate::util::generator_loops::close_loops_around;
use crate::util::is_blocked_by_try_statement::{is_break_blocked_by_try_statement, try_around_return};
use crate::util::symbols::rename_unusable_identifier;

/// A block of the try statement as a Luau function without parameters.
fn transform_block_function(state: &mut TransformState<'_>, block: P<Node>) -> Expr {
    // rbxts-rs: `function()`, for plugins (`live_before_statement`)
    let live = crate::plugins::live::push(state, || LiveFrame::function(0, &[]));
    let statements = transform_statement_list(state, Some(block), block.statements());
    crate::plugins::live::pop(state, live);
    create::function(Vec::new(), false, statements)
}

/// The variable of a catch clause.
fn catch_variable(clause: P<Node>) -> Option<P<Node>> {
    let declaration = clause.as_catch_clause().variable_declaration?;
    Some(declaration.name().expect("a catch variable has a name"))
}

fn transform_catch_clause(state: &mut TransformState<'_>, node: P<Node>) -> Expr {
    let clause = node.as_catch_clause();
    let mut parameters: Vec<AnyIdentifier> = Vec::new();
    let mut statements = Vec::new();

    if let Some(name) = catch_variable(node) {
        // rbxts-rs: roblox-ts writes `catch (error)` and `catch (end)` as they are, which hides the global that `throw`
        // calls, or crashes the renderer. Other declarations with such a name are refused, but `error` is what many
        // people call a caught value.
        rename_unusable_identifier(state, name);
        parameters.push(transform_binding_name(state, name, &mut statements, None));
    }

    // rbxts-rs: `function(e)`, for plugins (`live_before_statement`)
    let live = crate::plugins::live::push(state, || LiveFrame::function(parameters.len(), &statements));
    statements.extend(transform_statement_list(state, Some(clause.block), clause.block.statements()));
    crate::plugins::live::pop(state, live);

    create::function(parameters, false, statements)
}

/// The `TS.try` call's arguments: the try function, the catch function (or `nil`), and the finally function.
fn transform_try_call_args(state: &mut TransformState<'_>, node: P<Node>, finally_block: P<Node>) -> Vec<Expr> {
    let statement = node.as_try_statement();
    vec![
        transform_block_function(state, statement.try_block),
        match statement.catch_clause {
            Some(catch_clause) => transform_catch_clause(state, catch_clause),
            None => Expr::Nil,
        },
        transform_block_function(state, finally_block),
    ]
}

fn uses_any(try_uses: TryUses) -> bool {
    try_uses.uses_return || try_uses.uses_break || try_uses.uses_continue
}

/// `transformIntoTryCall`, given the transformed arguments: the try uses are final once the functions are
/// transformed.
fn transform_into_try_call(
    state: &mut TransformState<'_>,
    node: P<Node>,
    exit_type_id: &Expr,
    returns_id: &Expr,
    try_uses: TryUses,
    try_call_args: Vec<Expr>,
) -> Stmt {
    let try_call = create::call(state.ts(node, "try"), try_call_args);
    if !uses_any(try_uses) {
        return create::call_statement(try_call);
    }

    create::locals(exit_ids(exit_type_id, returns_id, try_uses), vec![try_call])
}

/// The variables for how a block wants to leave: the second one only for a `return`.
fn exit_ids(exit_type_id: &Expr, returns_id: &Expr, try_uses: TryUses) -> Vec<AnyIdentifier> {
    let mut ids = vec![as_any_identifier(exit_type_id.clone())];
    if try_uses.uses_return {
        ids.push(as_any_identifier(returns_id.clone()));
    }
    ids
}

fn create_flow_control_condition(
    state: &mut TransformState<'_>,
    node: P<Node>,
    exit_type_id: &Expr,
    flow_control_constant: &str,
) -> Expr {
    create::binary(exit_type_id.clone(), BinaryOperator::Eq, state.ts(node, flow_control_constant))
}

/// `FlowControlCase`
struct FlowControlCase {
    condition: Expr,
    statements: Vec<Stmt>,
}

fn collapse_flow_control_cases(exit_type_id: &Expr, mut cases: Vec<FlowControlCase>) -> IfStatement {
    let last = cases.pop().expect("there is a flow control case");
    let mut next_statement =
        IfStatement { condition: exit_type_id.clone(), statements: last.statements, else_body: ElseBody::default() };

    while let Some(case) = cases.pop() {
        next_statement = IfStatement {
            condition: case.condition,
            statements: case.statements,
            else_body: ElseBody::If(Box::new(next_statement)),
        };
    }

    next_statement
}

/// `return` after the try statement `node`, with what a `return` in one of its blocks gave (`create_return`).
fn return_from_block(state: &mut TransformState<'_>, node: P<Node>, returns_id: &Expr) -> Stmt {
    let parent = node.parent().expect("a try statement has a parent");
    let mut values = vec![returns_id.clone()];
    if let Some(around) = try_around_return(parent) {
        state.mark_try_uses(TryUse::Return);
        if !state.untagged_tries.contains(&around) {
            values.insert(0, state.ts(node, "TRY_RETURN"));
        }
    } else if returns_lua_tuple(state, node) {
        let count = create::property(returns_id.clone(), "n");
        values = vec![create::call(globals::unpack(), vec![returns_id.clone(), create::number(1.0), count])];
    }
    Stmt::Return(ReturnStatement { expressions: close_loops_around(state, parent, values) })
}

/// What follows a try statement whose blocks leave it, or `None` when none does.
fn transform_flow_control(
    state: &mut TransformState<'_>,
    node: P<Node>,
    exit_type_id: &Expr,
    returns_id: &Expr,
    try_uses: TryUses,
) -> Option<IfStatement> {
    if !uses_any(try_uses) {
        return None;
    }
    let mut flow_control_cases = Vec::new();

    let parent = node.parent().expect("a try statement has a parent");
    let break_blocked = is_break_blocked_by_try_statement(parent);
    if try_uses.uses_break && break_blocked {
        state.mark_try_uses(TryUse::Break);
    }
    if try_uses.uses_continue && break_blocked {
        state.mark_try_uses(TryUse::Continue);
    }

    if try_uses.uses_return {
        flow_control_cases.push(FlowControlCase {
            condition: create_flow_control_condition(state, node, exit_type_id, "TRY_RETURN"),
            statements: vec![return_from_block(state, node, returns_id)],
        });
    }

    if break_blocked && (try_uses.uses_break || try_uses.uses_continue) {
        flow_control_cases.push(FlowControlCase {
            condition: exit_type_id.clone(),
            statements: vec![create::return_stmt(exit_type_id.clone())],
        });
    } else {
        if try_uses.uses_break {
            flow_control_cases.push(FlowControlCase {
                condition: create_flow_control_condition(state, node, exit_type_id, "TRY_BREAK"),
                statements: vec![create::break_stmt()],
            });
        }
        if try_uses.uses_continue {
            flow_control_cases.push(FlowControlCase {
                condition: create_flow_control_condition(state, node, exit_type_id, "TRY_CONTINUE"),
                // rbxts-rs: a try statement inside a switch continues the loop, not the switch (`create_continue`)
                statements: create_continue(state, node),
            });
        }
    }

    Some(collapse_flow_control_cases(exit_type_id, flow_control_cases))
}

/// `transformTryStatement`
pub fn transform_try_statement(state: &mut TransformState<'_>, node: P<Node>) -> Vec<Stmt> {
    let Some(finally_block) = node.as_try_statement().finally_block else { return transform_try_catch(state, node) };

    let mut statements = Vec::new();
    let exit_type_id = Expr::TemporaryIdentifier(temp_id("exitType"));
    let returns_id = Expr::TemporaryIdentifier(temp_id("returns"));

    // rbxts-rs: roblox-ts reads the pushed `TryUses` object after its functions are transformed; here the record is
    // popped at that point, which gives the same values.
    state.push_try_uses_stack();
    let try_call_args = transform_try_call_args(state, node, finally_block);
    let try_uses = state.pop_try_uses_stack().expect("the try uses were pushed");
    statements.push(transform_into_try_call(state, node, &exit_type_id, &returns_id, try_uses, try_call_args));

    let flow_control = transform_flow_control(state, node, &exit_type_id, &returns_id, try_uses);
    statements.extend(flow_control.map(|flow_control| Stmt::If(Box::new(flow_control))));

    statements
}

/// How the caught value gets its name.
enum CaughtValue {
    /// `catch {}`, or a variable that nothing reads.
    Unused,
    /// The second variable of the `pcall` is the catch variable.
    Direct(AnyIdentifier),
    /// `local e = _error` in the branch.
    InBranch(P<Node>),
}

/// The name for the caught value. The `pcall` declares its variables around the try statement, so the catch variable can
/// only be one of them if no other variable there has its name.
fn caught_value(state: &mut TransformState<'_>, node: P<Node>, clause: P<Node>, may_be_direct: bool) -> CaughtValue {
    let Some(name) = catch_variable(clause) else { return CaughtValue::Unused };
    if name.kind() != Kind::Identifier {
        return CaughtValue::InBranch(name);
    }
    let symbol = state.checker.get_symbol_at_location_exported(name).expect("a catch variable has a symbol");
    let file = state.source_file;
    if state.checker.get_references_to_symbol_in_file(file, symbol).into_iter().all(|reference| reference == name) {
        return CaughtValue::Unused;
    }

    rename_unusable_identifier(state, name);
    if may_be_direct
        && (state.symbol_to_id_map.contains_key(&symbol)
            || state.checker.resolve_name_exported(name.text(), Some(node), SymbolFlags::Value, false).is_none())
    {
        return CaughtValue::Direct(transform_binding_name(state, name, &mut Vec::new(), None));
    }
    CaughtValue::InBranch(name)
}

/// rbxts-rs: a try statement without a `finally`. roblox-ts calls `TS.try` with a function for the `catch` too.
///
/// ```lua
/// local _success, e = pcall(function()
///     try block
/// end)
/// if not _success then
///     catch block
/// end
/// ```
///
/// The `catch` block is no function, so it can return, break and continue. When the try block does, its function
/// returns the kind of exit and the value to return, as for `TS.try`. If its only way out is to return, the value is
/// enough (`untagged_tries`).
fn transform_try_catch(state: &mut TransformState<'_>, node: P<Node>) -> Vec<Stmt> {
    let statement = node.as_try_statement();
    let clause = statement.catch_clause.expect("a try statement has a catch or a finally block");
    let catch_block = clause.as_catch_clause().block;

    let exits = EarlyExits::of(statement.try_block);
    let untagged = exits.returns && !exits.breaks && !exits.continues && always_exits(statement.try_block);
    if untagged {
        state.untagged_tries.insert(node);
    }
    state.push_try_uses_stack();
    let try_function = transform_block_function(state, statement.try_block);
    let try_uses = state.pop_try_uses_stack().expect("the try uses were pushed");

    let success_id = Expr::TemporaryIdentifier(temp_id("success"));
    let returns_id = Expr::TemporaryIdentifier(temp_id("returns"));
    let mut ids = vec![as_any_identifier(success_id.clone())];
    let caught = caught_value(state, node, clause, !uses_any(try_uses));
    // the second value that `pcall` returns: the error, or what the try block gives
    let second_id = Expr::TemporaryIdentifier(temp_id(match uses_any(try_uses) {
        false => "error",
        true if untagged => "result",
        true => "exitType",
    }));
    match &caught {
        CaughtValue::Direct(id) => ids.push(id.clone()),
        _ if untagged => ids.push(as_any_identifier(second_id.clone())),
        _ if uses_any(try_uses) => ids.extend(exit_ids(&second_id, &returns_id, try_uses)),
        CaughtValue::InBranch(_) => ids.push(as_any_identifier(second_id.clone())),
        CaughtValue::Unused => {}
    }
    let call = create::call(globals::pcall(), vec![try_function]);
    let declaration = create::locals(ids, vec![call.clone()]);

    let mut catch_statements = Vec::new();
    if let CaughtValue::InBranch(name) = caught {
        let mut bindings = Vec::new();
        let id = transform_binding_name(state, name, &mut bindings, None);
        catch_statements.push(create::local(id, Some(second_id.clone())));
        catch_statements.extend(bindings);
    }
    // the block, inside `if not _success then`, for plugins (`live_before_statement`)
    let live = crate::plugins::live::push(state, || LiveFrame::block(std::slice::from_ref(&declaration)));
    crate::plugins::live::grow(state, live, &catch_statements);
    catch_statements.extend(transform_statement_list(state, Some(catch_block), catch_block.statements()));
    crate::plugins::live::pop(state, live);

    let failed = create::unary(rbxts_luau::UnaryOperator::Not, success_id.clone());
    if untagged {
        let returned = return_from_block(state, node, &second_id);
        return if catch_statements.is_empty() {
            vec![declaration, create::if_stmt(success_id, vec![returned], ElseBody::default())]
        } else if always_exits(catch_block) {
            vec![declaration, create::if_stmt(failed, catch_statements, ElseBody::default()), returned]
        } else {
            vec![declaration, create::if_stmt(failed, catch_statements, ElseBody::Block(vec![returned]))]
        };
    }

    match transform_flow_control(state, node, &second_id, &returns_id, try_uses) {
        Some(mut flow_control) if catch_statements.is_empty() => {
            // a failed call has the error where `flow_control` looks for the kind of exit
            if flow_control.else_body == ElseBody::default() {
                flow_control.condition = create::binary(success_id, BinaryOperator::And, flow_control.condition);
                vec![declaration, Stmt::If(Box::new(flow_control))]
            } else {
                let flow_control = vec![Stmt::If(Box::new(flow_control))];
                vec![declaration, create::if_stmt(success_id, flow_control, ElseBody::default())]
            }
        }
        Some(flow_control) => {
            vec![declaration, create::if_stmt(failed, catch_statements, ElseBody::If(Box::new(flow_control)))]
        }
        None if catch_statements.is_empty() => vec![create::call_statement(call)],
        None => vec![declaration, create::if_stmt(failed, catch_statements, ElseBody::default())],
    }
}
