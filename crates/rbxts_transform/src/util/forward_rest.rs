//! rbxts-rs: a rest parameter that is only passed on needs no table. `transform_parameters` sees that in the TypeScript, but
//! not where a callback passes it on that is written into its loop: `listeners.forEach((listener) => listener(...args))`.

use rbxts_luau::evaluation::node::{LuauNode, for_each_child};
use rbxts_luau::{AnyIdentifier, Expr, Stmt};

use crate::plugins::luau_walk::{Visit, walk_statements};

fn is_rest(expression: &Expr, rest: &AnyIdentifier) -> bool {
    match (expression, rest) {
        (Expr::Identifier(a), AnyIdentifier::Identifier(b)) => a.name == b.name,
        (Expr::TemporaryIdentifier(a), AnyIdentifier::Temporary(b)) => a.id == b.id,
        _ => false,
    }
}

fn is_unpacked(expression: &Expr, rest: &AnyIdentifier) -> bool {
    matches!(expression, Expr::Call(call)
        if matches!(&call.expression, Expr::Identifier(callee) if callee.name == "unpack")
            && matches!(&call.args[..], [list] if is_rest(list, rest)))
}

/// `node` uses `rest` in another way than as `unpack(rest)`, does so in a function, where `...` is another, or declares
/// something with its name.
fn needs_table(node: LuauNode<'_>, rest: &AnyIdentifier, in_function: bool) -> bool {
    let in_function = match node {
        LuauNode::Expr(e) if is_unpacked(e, rest) => return in_function,
        LuauNode::Expr(e) if is_rest(e, rest) => return true,
        LuauNode::Id(id) if is_rest(&Expr::from(id.clone()), rest) => return true,
        LuauNode::Expr(Expr::Function(_))
        | LuauNode::Stmt(Stmt::FunctionDeclaration(_) | Stmt::MethodDeclaration(_)) => true,
        _ => in_function,
    };
    let mut found = false;
    for_each_child(node, &mut |child| found = found || needs_table(child, rest, in_function));
    found
}

/// Leaves out `local args = { ... }` in the finished body of a function whose `args` are only passed on, and writes `...`
/// for `unpack(args)`.
pub fn forward_rest(statements: &mut Vec<Stmt>) {
    let rest = statements.iter().enumerate().find_map(|(position, statement)| match statement {
        Stmt::VariableDeclaration(declaration) => match (&declaration.left[..], &declaration.right[..]) {
            ([rest], [Expr::Array(values)]) if matches!(&values[..], [Expr::VarArgs]) => Some((position, rest.clone())),
            _ => None,
        },
        _ => None,
    });
    let Some((position, rest)) = rest else { return };
    let mut others = statements.iter().enumerate().filter(|&(index, _)| index != position);
    if others.any(|(_, statement)| needs_table(LuauNode::Stmt(statement), &rest, false)) {
        return;
    }
    statements.remove(position);
    walk_statements(statements, &mut |visit| {
        if let Visit::Expr(expression) = visit
            && is_unpacked(expression, &rest)
        {
            *expression = Expr::VarArgs;
        }
    });
}
