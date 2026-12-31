//! rbxts-rs: `local ids = …` instead of `local _newValue = …` and `local ids = _newValue` after it.

use rustc_hash::FxHashMap;

use rbxts_luau::evaluation::node::{LuauNode, for_each_child};
use rbxts_luau::{AnyIdentifier, Expr, Stmt};

use crate::util::evaluation::substitute::substitute_stmts;

/// Whether the statements can't use the variable `name` for their temporary `temp`: they have something else of that
/// name, or a function holds on to the temporary, which would see later assignments to the variable.
fn is_in_the_way(node: LuauNode<'_>, name: &AnyIdentifier, temp: u32, in_function: bool) -> bool {
    let (same_name, same_temp, is_function) = match node {
        LuauNode::Expr(Expr::Identifier(id)) | LuauNode::Id(AnyIdentifier::Identifier(id)) => {
            (matches!(name, AnyIdentifier::Identifier(name) if name.name == id.name), false, false)
        }
        LuauNode::Expr(Expr::TemporaryIdentifier(id)) => (false, id.id == temp, false),
        LuauNode::Expr(Expr::Function(_))
        | LuauNode::Stmt(Stmt::FunctionDeclaration(_) | Stmt::MethodDeclaration(_)) => (false, false, true),
        _ => (false, false, false),
    };
    let mut found = same_name || (in_function && same_temp);
    for_each_child(node, &mut |child| {
        found = found || is_in_the_way(child, name, temp, in_function || is_function);
    });
    found
}

/// `declaration` declares a variable with the value of a temporary that `prereqs` declare: gives the variable's name to
/// the temporary and returns true, or false if the declaration is needed.
pub fn declare_directly(prereqs: &mut [Stmt], declaration: &Stmt) -> bool {
    let Stmt::VariableDeclaration(declaration) = declaration else { return false };
    let ([name], [Expr::TemporaryIdentifier(temp)]) = (&declaration.left[..], &declaration.right[..]) else {
        return false;
    };
    // a temporary with a binding is a variable of the program
    if temp.facts.binding().is_some() {
        return false;
    }
    let is_temp = |id: &AnyIdentifier| matches!(id, AnyIdentifier::Temporary(id) if id.id == temp.id);
    let declared_at = prereqs
        .iter()
        .position(|statement| matches!(statement, Stmt::VariableDeclaration(local) if local.left.iter().any(is_temp)));
    let Some(declared_at) = declared_at else { return false };
    let statements = &mut prereqs[declared_at..];
    if statements.iter().any(|statement| is_in_the_way(LuauNode::Stmt(statement), name, temp.id, false)) {
        return false;
    }

    let Stmt::VariableDeclaration(local) = &mut statements[0] else { unreachable!("found above") };
    for id in local.left.iter_mut().filter(|id| is_temp(id)) {
        *id = name.clone();
    }
    substitute_stmts(statements, &FxHashMap::from_iter([(temp.id, name.clone().into())]));
    true
}
