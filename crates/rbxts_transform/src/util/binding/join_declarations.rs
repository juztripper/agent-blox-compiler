//! rbxts-rs: `local id, count = _item.id, _item.count` instead of a line for each name.

use rbxts_luau::{Expr, Stmt, create};

/// Names that need a longer line have a line each.
const MAX_WIDTH: usize = 100;

/// How long an identifier or a key is, about: a temporary gets its name later.
fn width(expression: &Expr) -> usize {
    match expression {
        Expr::Identifier(id) => id.name.len(),
        Expr::TemporaryIdentifier(id) => id.name.len() + 1,
        Expr::Number(number) => number.value.len() + 2,
        Expr::String(string) => string.value.len(),
        _ => 0,
    }
}

/// How long `name` and `parent.key` are in `local name = parent.key`. None for another statement. The key is known, so
/// nothing in such a declaration depends on one before it.
fn width_of_read(statement: &Stmt, parent: &Expr) -> Option<usize> {
    let Stmt::VariableDeclaration(declaration) = statement else { return None };
    let ([name], [value]) = (&declaration.left[..], &declaration.right[..]) else { return None };
    let key = match value {
        Expr::PropertyAccess(access) if access.expression == *parent => access.name.len(),
        Expr::ComputedIndex(access) if access.expression == *parent && access.index.is_simple_primitive() => {
            width(&access.index)
        }
        _ => return None,
    };
    Some(width(&name.clone().into()) + width(parent) + key + ", , .".len())
}

/// Joins the declarations from `start` on that follow each other and read what `parent` holds, where they fit on a line.
pub fn join_declarations(statements: &mut Vec<Stmt>, start: usize, parent: &Expr) {
    let mut rest = statements.split_off(start).into_iter().peekable();
    while let Some(statement) = rest.next() {
        let Some(mut width) = width_of_read(&statement, parent) else {
            statements.push(statement);
            continue;
        };
        let first = statements.len();
        statements.push(statement);
        while let Some(next) = rest.peek().and_then(|next| width_of_read(next, parent)) {
            width += next;
            statements.extend(rest.next());
        }
        if statements.len() > first + 1 && width + "local  = ".len() <= MAX_WIDTH {
            let (mut left, mut right) = (Vec::new(), Vec::new());
            for statement in statements.drain(first..) {
                let Stmt::VariableDeclaration(declaration) = statement else { unreachable!("it is a read") };
                left.extend(declaration.left);
                right.extend(declaration.right);
            }
            statements.push(create::locals(left, right));
        }
    }
}
