//! rbxts-rs: `local function load(key) … end` and `local load = TS.async(load)`, instead of a function without a name in
//! `TS.async(function(key) … end)`: Luau names a function only where it is declared, for stack traces and the profiler.

use rbxts_luau::{AssignmentOperator, Expr, FunctionExpression, Stmt, create, globals};

use crate::classes::prereqs::as_any_identifier;

/// `TS.async(function(…) … end)`, as the function and the call without it. Gives another expression back.
fn split(value: Expr) -> Result<(Expr, FunctionExpression), Expr> {
    match value {
        Expr::Call(mut call)
            if matches!(&call.args[..], [Expr::Function(_)])
                && call.expression == create::property(globals::ts(), "async") =>
        {
            let Some(Expr::Function(function)) = call.args.pop() else { unreachable!("matched above") };
            Ok((call.expression, *function))
        }
        value => Err(value),
    }
}

/// The declaration of the variable `name` with the value of an async function, or its assignment if it is declared
/// already. A second `local` keeps it a constant, which makes the functions that use it cheaper. The function can't use
/// `name` itself then: such a variable is declared before its function.
pub fn declare_async_function(name: Expr, value: Expr, localize: bool, calls_itself: bool) -> Result<[Stmt; 2], Expr> {
    let (callee, FunctionExpression { parameters, has_dot_dot_dot, statements, .. }) = split(value)?;
    let function = create::function_declaration(localize, name.clone(), parameters, has_dot_dot_dot, statements);
    let value = create::call(callee, vec![name.clone()]);
    let assignment = if localize && !calls_itself {
        create::local(as_any_identifier(name), Some(value))
    } else {
        create::assignment(name, AssignmentOperator::Assign, value)
    };
    Ok([function, assignment])
}

/// `table[key] = value` for a table of this file (a class, an instance or an object), which takes a second assignment
/// without a side effect. An async function gets the name of its key.
pub fn assign_field(table: Expr, key: Expr, value: Expr) -> Vec<Stmt> {
    let assign =
        |key, value| create::assignment(create::computed_index(table.clone(), key), AssignmentOperator::Assign, value);
    let name = match &key {
        Expr::String(name) if rbxts_luau::is_valid_identifier(&name.value) => name.value.clone(),
        _ => return vec![assign(key, value)],
    };
    let (callee, FunctionExpression { mut parameters, has_dot_dot_dot, statements, .. }) = match split(value) {
        Ok(parts) => parts,
        Err(value) => return vec![assign(key, value)],
    };
    let is_method = parameters.first().is_some_and(|first| *first == as_any_identifier(globals::self_()));
    let function = if is_method {
        parameters.remove(0);
        create::method_declaration(table.clone(), name.clone(), parameters, has_dot_dot_dot, statements)
    } else {
        let target = create::property(table.clone(), name.clone());
        create::function_declaration(false, target, parameters, has_dot_dot_dot, statements)
    };
    let value = create::call(callee, vec![create::property(table.clone(), name)]);
    vec![function, assign(key, value)]
}

/// Whether `declaration` gives the function that `function` declares to `TS.async`, under the same name.
fn belongs_to(function: &Stmt, declaration: &Stmt) -> bool {
    let (Stmt::FunctionDeclaration(function), Stmt::VariableDeclaration(declaration)) = (function, declaration) else {
        return false;
    };
    let ([name], [Expr::Call(call)]) = (&declaration.left[..], &declaration.right[..]) else { return false };
    function.localize && Expr::from(name.clone()) == function.name && call.args == [function.name.clone()]
}

/// Takes the names out of a list again, for a function that comes close to 200 locals: each of them is one more. Gives
/// where each statement is then.
pub fn join_async_functions(statements: &mut Vec<Stmt>) -> Vec<usize> {
    let mut places = Vec::with_capacity(statements.len());
    let mut joined: Vec<Stmt> = Vec::with_capacity(statements.len());
    for mut statement in std::mem::take(statements) {
        if joined.last().is_some_and(|before| belongs_to(before, &statement)) {
            let Some(Stmt::FunctionDeclaration(function)) = joined.pop() else { unreachable!("checked above") };
            let Stmt::VariableDeclaration(declaration) = &mut statement else { unreachable!("checked above") };
            let [Expr::Call(call)] = &mut declaration.right[..] else { unreachable!("checked above") };
            call.args = vec![create::function(function.parameters, function.has_dot_dot_dot, function.statements)];
        }
        joined.push(statement);
        places.push(joined.len() - 1);
    }
    *statements = joined;
    places
}
