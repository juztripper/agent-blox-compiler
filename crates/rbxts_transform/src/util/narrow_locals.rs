//! rbxts-rs: a function may have 200 locals, and an expression that needs statements (`get()?.a?.b`, `list.map(…)`) leaves
//! some behind that nobody reads again. Where a function comes close to the limit, these get a `do … end` with the
//! statement that they are for, and async functions lose their names. Other functions stay as they are, which is easier to read.

use rbxts_luau::evaluation::node::{LuauNode, for_each_child};
use rbxts_luau::{AnyIdentifier, Assignment, AssignmentOperator, ElseBody, Expr, IfStatement, Stmt, create};
use rustc_hash::FxHashMap;

use crate::plugins::luau_walk::{Visit, walk_statements};
use crate::plugins::spill::is_crowded;
use crate::util::async_functions::join_async_functions;

/// The index of the last statement of a list that uses each temporary. `usize::MAX`: something after the list does.
type LastUses = FxHashMap<u32, usize>;

fn note_uses(node: LuauNode<'_>, index: usize, uses: &mut LastUses) {
    if let LuauNode::Expr(Expr::TemporaryIdentifier(id)) = node {
        uses.insert(id.id, index);
    }
    for_each_child(node, &mut |child| note_uses(child, index, uses));
}

fn names_any(node: LuauNode<'_>, ids: &[AnyIdentifier]) -> bool {
    if let LuauNode::Expr(Expr::Identifier(name)) = node {
        return ids.iter().any(|id| matches!(id, AnyIdentifier::Identifier(id) if id.name == name.name));
    }
    let mut found = false;
    for_each_child(node, &mut |child| found |= names_any(child, ids));
    found
}

/// The last use of what a statement declares, or its own index `at` if nobody uses it. None if it declares a variable of
/// the program.
fn last_use_of_temporaries(statement: &Stmt, at: usize, uses: &LastUses) -> Option<usize> {
    let last_use = |id: &AnyIdentifier| match id {
        AnyIdentifier::Temporary(id) => Some(uses.get(&id.id).map_or(at, |&last| last.max(at))),
        AnyIdentifier::Identifier(_) => None,
    };
    match statement {
        Stmt::VariableDeclaration(declaration) => {
            declaration.left.iter().try_fold(at, |last, id| Some(last.max(last_use(id)?)))
        }
        Stmt::FunctionDeclaration(function) if function.localize => match &function.name {
            Expr::TemporaryIdentifier(id) => last_use(&AnyIdentifier::Temporary(id.clone())),
            _ => None,
        },
        _ => Some(at),
    }
}

/// Statements from a temporary's to the last that uses it. Nothing after them uses what they declare, except for the
/// variables of `own`.
#[derive(Clone, Copy)]
struct Group {
    last: usize,
    /// The one statement that declares variables of the program: they go before the block.
    own: Option<usize>,
}

fn group_at(statements: &[Stmt], first: usize, uses: &LastUses) -> Option<Group> {
    if !matches!(statements[first], Stmt::VariableDeclaration(_)) {
        return None;
    }
    let mut group = Group { last: last_use_of_temporaries(&statements[first], first, uses)?, own: None };
    let mut at = first + 1;
    while at <= group.last {
        // (`usize::MAX` for one that is used after the list)
        let statement = statements.get(at)?;
        match (last_use_of_temporaries(statement, at, uses), statement) {
            (Some(end), _) => group.last = group.last.max(end),
            (None, Stmt::VariableDeclaration(declaration)) if group.own.is_none() => {
                // `local x = x` reads another `x`
                if statements[first..=at].iter().any(|s| names_any(LuauNode::Stmt(s), &declaration.left)) {
                    return None;
                }
                group.own = Some(at);
            }
            (None, _) => return None,
        }
        at += 1;
    }
    // the end of a macro: `-- ▲ ReadonlyArray.map ▲`
    while matches!(statements.get(group.last + 1), Some(Stmt::Comment(text)) if text.starts_with(" ▲")) {
        group.last += 1;
    }
    // nothing comes after the last statement of the list, so its locals are in nobody's way
    (group.last + 1 < statements.len()).then_some(group)
}

/// Puts the groups of a list into blocks, and notes where each of its statements is then.
fn narrow_list(statements: &mut Vec<Stmt>, after: Option<&Expr>) -> Vec<usize> {
    let joined = join_async_functions(statements);
    let mut uses = LastUses::default();
    for (index, statement) in statements.iter().enumerate() {
        note_uses(LuauNode::Stmt(statement), index, &mut uses);
    }
    if let Some(after) = after {
        note_uses(LuauNode::Expr(after), usize::MAX, &mut uses);
    }
    let mut groups = Vec::new();
    let mut at = 0;
    while at < statements.len() {
        let group = group_at(statements, at, &uses);
        groups.push((at, group));
        at = group.map_or(at, |group| group.last) + 1;
    }

    let mut places = Vec::with_capacity(statements.len());
    let mut old = std::mem::take(statements).into_iter();
    for (first, group) in groups {
        let Some(Group { last, own }) = group else {
            places.push(statements.len());
            statements.extend(old.next());
            continue;
        };
        let mut group: Vec<Stmt> = old.by_ref().take(last + 1 - first).collect();
        if let Some(own) = own {
            // `local value; do … value = … end`
            let Stmt::VariableDeclaration(declaration) = &mut group[own - first] else { unreachable!() };
            let left = std::mem::take(&mut declaration.left);
            let right = std::mem::take(&mut declaration.right);
            if right.is_empty() {
                group.remove(own - first);
            } else {
                let targets = left.iter().cloned().map(Expr::from).collect();
                let assignment = Assignment { left: targets, operator: AssignmentOperator::Assign, right };
                group[own - first] = Stmt::Assignment(Box::new(assignment));
            }
            statements.push(create::locals(left, Vec::new()));
        }
        // groups in the group, for the locals of its other statements
        let mut rest = group.split_off(1);
        narrow_list(&mut rest, None);
        group.append(&mut rest);
        places.extend(std::iter::repeat_n(statements.len(), last + 1 - first));
        statements.push(create::do_stmt(group));
    }
    joined.into_iter().map(|at| places[at]).collect()
}

/// [`narrow_list`] for a block and the blocks in it, but not the functions.
fn narrow_block(statements: &mut Vec<Stmt>, after: Option<&Expr>) -> Vec<usize> {
    fn narrow_if(node: &mut IfStatement) {
        narrow_block(&mut node.statements, None);
        match &mut node.else_body {
            ElseBody::If(next) => narrow_if(next),
            ElseBody::Block(statements) => {
                narrow_block(statements, None);
            }
        }
    }
    for statement in statements.iter_mut() {
        match statement {
            Stmt::Do(node) => drop(narrow_block(&mut node.statements, None)),
            Stmt::While(node) => drop(narrow_block(&mut node.statements, None)),
            Stmt::Repeat(node) => {
                let node = &mut **node;
                narrow_block(&mut node.statements, Some(&node.condition));
            }
            Stmt::If(node) => narrow_if(node),
            Stmt::NumericFor(node) => drop(narrow_block(&mut node.statements, None)),
            Stmt::For(node) => drop(narrow_block(&mut node.statements, None)),
            _ => {}
        }
    }
    narrow_list(statements, after)
}

/// Narrows the locals of the functions in a file that come close to the limit, and those of the file itself. Gives where
/// each of the file's statements is then, if that changed.
pub fn narrow_locals(statements: &mut Vec<Stmt>) -> Option<Vec<usize>> {
    walk_statements(statements, &mut |visit| {
        if let Visit::Body { parameters, statements, .. } = visit
            && is_crowded(statements, parameters)
        {
            narrow_block(statements, None);
        }
    });
    is_crowded(statements, 0).then(|| narrow_block(statements, None))
}
