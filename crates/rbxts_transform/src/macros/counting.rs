//! rbxts-rs: `list.filter(f).size()` and `isEmpty()`: nothing else sees the list that `filter` makes, so its loop only
//! counts. It still goes to the end, because the callback can have effects.

use rbxts_luau::evaluation::node::LuauNode;
use rbxts_luau::{AnyIdentifier, BinaryOperator, ElseBody, Expr, Stmt, create};
use rustc_hash::FxHashMap;

use super::callbacks::count_uses;
use crate::classes::prereqs::temp_id;
use crate::util::evaluation::substitute::substitute_stmts;

/// What `method` gives for `list`, if `statements` end with the loop of `filter` that makes this list. The loop then
/// counts instead.
pub fn count_filtered(method: &str, statements: &mut Vec<Stmt>, list: &Expr) -> Option<Expr> {
    let Expr::TemporaryIdentifier(list) = list else { return None };
    if !matches!(method, "ArrayLike.size" | "ReadonlyArray.isEmpty")
        || !matches!(statements.last(), Some(Stmt::Comment(text)) if text == " ▲ ReadonlyArray.filter ▲")
    {
        return None;
    }
    let is_header = |statement: &Stmt| matches!(statement, Stmt::Comment(text) if text == " ▼ ReadonlyArray.filter ▼");
    let header = statements.iter().rposition(is_header)?;
    let [_, Stmt::VariableDeclaration(made), Stmt::VariableDeclaration(length), rest @ .., Stmt::For(_), _] =
        &statements[header..]
    else {
        return None;
    };
    let ([AnyIdentifier::Temporary(made)], [AnyIdentifier::Temporary(length)]) = (&made.left[..], &length.left[..])
    else {
        return None;
    };
    // (`rest`: where the loop stops if the list grows)
    if made.id != list.id || rest.len() > 1 {
        return None;
    }
    let count = temp_id("count");
    let replacements = FxHashMap::from_iter([(length.id, Expr::from(count.clone()))]);
    let list = list.id;
    let uses: usize = statements[header + 2..].iter().map(|s| count_uses(LuauNode::Stmt(s), list)).sum();
    let mut counting = statements.split_off(header + 2);
    let mut dropped = 0;
    for statement in &mut counting {
        if let Stmt::For(the_loop) = statement {
            drop_values(&mut the_loop.statements, list, &mut dropped);
        }
    }
    assert_eq!(uses, dropped, "`filter` only puts values into its list");
    substitute_stmts(&mut counting, &replacements);
    if let Stmt::VariableDeclaration(length) = &mut counting[0] {
        length.left = vec![count.clone().into()];
    }
    // without the list
    statements.pop();
    statements.append(&mut counting);
    let count = Expr::from(count);
    Some(if method == "ArrayLike.size" {
        count
    } else {
        create::binary(count, BinaryOperator::Eq, create::number(0.0))
    })
}

/// Leaves out each `list[length] = value`.
fn drop_values(statements: &mut Vec<Stmt>, list: u32, dropped: &mut usize) {
    fn in_if(branch: &mut rbxts_luau::IfStatement, list: u32, dropped: &mut usize) {
        drop_values(&mut branch.statements, list, dropped);
        match &mut branch.else_body {
            ElseBody::If(next) => in_if(next, list, dropped),
            ElseBody::Block(statements) => drop_values(statements, list, dropped),
        }
    }
    statements.retain(|statement| {
        let is_value = matches!(statement, Stmt::Assignment(assignment)
            if matches!(&assignment.left[..], [Expr::ComputedIndex(target)]
                if matches!(&target.expression, Expr::TemporaryIdentifier(id) if id.id == list)));
        *dropped += usize::from(is_value);
        !is_value
    });
    for statement in statements {
        match statement {
            Stmt::If(branch) => in_if(branch, list, dropped),
            Stmt::Do(block) => drop_values(&mut block.statements, list, dropped),
            _ => {}
        }
    }
}
