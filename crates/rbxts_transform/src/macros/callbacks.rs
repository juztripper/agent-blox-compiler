//! rbxts-rs: the function written as the callback of a list, set or map (`list.map((item) => item.price)`). roblox-ts
//! stores it and calls it for every item with the item, its index and the list. Here it is only given what it takes, and
//! a small one becomes the body of the loop: up to half the time in a live game, most for short lists. Luau inlines small
//! functions there itself, but still makes the function each time. A longer one gains nothing.

use rbxts_luau::evaluation::node::{LuauNode, for_each_child};
use rbxts_luau::{
    AnyIdentifier, AssignmentOperator, BinaryOperator, CallExpression, Expr, ForStatement, FunctionExpression, Stmt,
    TemporaryIdentifier, UnaryOperator, create,
};
use rustc_hash::FxHashMap;
use tsrs_ast::{Kind, ModifierFlags, Node};
use tsrs_core::P;

use crate::classes::prereqs::temp_id;
use crate::classes::transform_state::TransformState;
use crate::macros::growing_lists::end_at_first_length;
use crate::nodes::statements::transform_return_statement::is_tuple_macro;
use crate::plugins::luau_walk::{Visit, walk_statements};
use crate::util::evaluation::facts::mark_constant_reference;
use crate::util::evaluation::substitute::substitute_stmt;
use crate::util::fold::negate;
use crate::util::offset::offset;
use crate::util::traversal::{has_syntactic_modifier, skip_downwards, skip_upwards};
use crate::util::types::get_first_defined_symbol;
use crate::util::wrap_expression_statement::wrap_expression_statement;

/// The methods whose expansion is a loop that calls the callback first: `for k, v in list` with `(v, k - 1, list)`,
/// `for k, v in map` with `(v, k, map)` and `for v in set` with `(v, v, set)`.
pub const LOOPS: [&str; 10] = [
    "ReadonlyArray.every",
    "ReadonlyArray.filter",
    "ReadonlyArray.find",
    "ReadonlyArray.findIndex",
    "ReadonlyArray.forEach",
    "ReadonlyArray.map",
    "ReadonlyArray.mapFiltered",
    "ReadonlyArray.some",
    "ReadonlyMap.forEach",
    "ReadonlySet.forEach",
];

/// Its loop is `for i = 1, #list` with `result = callback(result, list[i], i - 1, list)`.
const REDUCE: &str = "ReadonlyArray.reduce";

/// The function goes on when its call is over: it is `async` or a generator.
fn goes_on_later(function: P<Node>) -> bool {
    has_syntactic_modifier(function, ModifierFlags::Async)
        || function.body_data().is_some_and(|body| body.asterisk_token.is_some())
}

/// The function is written as the callback of a list, set or map method, which calls it at once and doesn't keep it: when
/// the statement around it is done, so is the function.
pub fn runs_at_once(state: &mut TransformState<'_>, function: P<Node>) -> bool {
    if !matches!(function.kind(), Kind::ArrowFunction | Kind::FunctionExpression) || goes_on_later(function) {
        return false;
    }
    let argument = skip_upwards(function);
    let Some(call) = argument.parent().filter(|call| call.kind() == Kind::CallExpression) else { return false };
    let Some(callee) = call.expression().filter(|&callee| callee != argument) else { return false };
    let t = state.get_type(callee);
    let t = state.checker.get_non_optional_type(t);
    let Some(symbol) = get_first_defined_symbol(state, t) else { return false };
    let r#macro = state.macro_manager.get_property_call_macro(state.checker, symbol);
    r#macro.is_some_and(|m| LOOPS.contains(&m.name) || matches!(m.name, REDUCE | "Array.sort"))
}

/// Notes that nobody takes the value of the callback in `list.forEach((item) => expression)`, so that `expression` is
/// written as a statement: `ready && start(item)` as an `if`, and `total += item` without a copy of the total.
pub fn note_unused_result(state: &mut TransformState<'_>, method: &str, arguments: &[P<Node>]) {
    let Some(callback) = arguments.first().map(|&argument| skip_downwards(argument)) else { return };
    if !method.ends_with(".forEach") || callback.kind() != Kind::ArrowFunction || goes_on_later(callback) {
        return;
    }
    let Some(value) = callback.body().filter(|body| body.kind() != Kind::Block).map(skip_downwards) else { return };
    if value.kind() != Kind::CallExpression || !is_tuple_macro(state, value) {
        state.unused_results.insert(callback);
    }
}

/// What the loop of a method goes over.
#[derive(Clone, Copy, PartialEq, Eq)]
enum Over {
    Array,
    Map,
    Set,
}

/// The largest callback, in nodes of the syntax tree, that becomes the body of its loop.
const SMALL: usize = 40;

/// A callback that is written into the loop: it stands for `id` until the loop is there.
pub struct InlineCallback {
    over: Over,
    id: TemporaryIdentifier,
    function: FunctionExpression,
}

/// The number of arguments a written callback of `method` takes, if the loop can leave the others out.
pub fn argument_count(method: &str, callback: &Expr) -> Option<usize> {
    match callback {
        Expr::Function(function) if (LOOPS.contains(&method) || method == REDUCE) && !function.has_dot_dot_dot => {
            Some(function.parameters.len())
        }
        _ => None,
    }
}

/// Takes a small callback out of the operands of the macro `method`, for [`InlineCallback::write`] once the macro is
/// expanded.
pub fn take_small(method: &str, callback: &mut Expr) -> Option<InlineCallback> {
    let Expr::Function(function) = &*callback else { return None };
    let over = match method.split('.').next() {
        Some("ReadonlyMap") => Over::Map,
        Some("ReadonlySet") => Over::Set,
        _ => Over::Array,
    };
    // the second one of a set is the first again
    let most = match over {
        _ if method == REDUCE => 3,
        Over::Set => 1,
        _ => 2,
    };
    // `(sum, item) => (sum += item.price)` may write to its result
    let written = usize::from(method == REDUCE);
    if function.native || function.parameters.len() > most || !is_small(function, written) {
        return None;
    }
    let id = temp_id("callback");
    let mut stand_in = Expr::TemporaryIdentifier(id.clone());
    mark_constant_reference(&mut stand_in);
    let Expr::Function(function) = std::mem::replace(callback, stand_in) else { unreachable!() };
    Some(InlineCallback { over, id, function: *function })
}

/// `error(message, 2)`, `debug.info(1, "l")`: what it does depends on the functions around it, so none may go missing.
fn counts_functions(call: &CallExpression) -> bool {
    match &call.expression {
        Expr::Identifier(callee) if callee.name == "error" => {
            call.args.get(1).is_some_and(|level| !matches!(level, Expr::Number(n) if n.value == "0" || n.value == "1"))
        }
        Expr::PropertyAccess(callee) => {
            matches!(&*callee.name, "info" | "traceback")
                && matches!(&callee.expression, Expr::Identifier(id) if id.name == "debug")
        }
        _ => false,
    }
}

/// Whether the function can stand in a loop: small, with no `return` but the last statement, with parameters that it
/// does not write to (but for the first `written`), and with nothing that counts functions.
fn is_small(function: &FunctionExpression, written: usize) -> bool {
    struct Walk<'a> {
        parameters: &'a [AnyIdentifier],
        nodes: usize,
        fits: bool,
    }
    fn walk(node: LuauNode<'_>, walk_state: &mut Walk<'_>, nested: bool) {
        walk_state.nodes += 1;
        match node {
            LuauNode::Stmt(Stmt::Return(_)) if !nested => walk_state.fits = false,
            LuauNode::Expr(Expr::Call(call)) if counts_functions(call) => walk_state.fits = false,
            LuauNode::Stmt(Stmt::Assignment(assignment)) => {
                let is_parameter = |target: &Expr| walk_state.parameters.iter().any(|p| is_reference(target, p));
                if assignment.left.iter().any(is_parameter) {
                    walk_state.fits = false;
                }
            }
            _ => {}
        }
        let nested = nested
            || matches!(
                node,
                LuauNode::Expr(Expr::Function(_))
                    | LuauNode::Stmt(Stmt::FunctionDeclaration(_) | Stmt::MethodDeclaration(_))
            );
        if walk_state.fits && walk_state.nodes <= SMALL {
            for_each_child(node, &mut |child| walk(child, walk_state, nested));
        }
    }
    let parameters = &function.parameters[written.min(function.parameters.len())..];
    let mut state = Walk { parameters, nodes: 0, fits: true };
    let (last, rest) = match function.statements.split_last() {
        Some((Stmt::Return(last), rest)) => (Some(last), rest),
        _ => (None, &function.statements[..]),
    };
    for statement in rest {
        walk(LuauNode::Stmt(statement), &mut state, false);
    }
    for value in last.iter().flat_map(|last| &last.expressions) {
        walk(LuauNode::Expr(value), &mut state, false);
    }
    state.fits && state.nodes <= SMALL && last.is_none_or(|last| last.expressions.len() <= 1)
}

fn is_reference(expression: &Expr, id: &AnyIdentifier) -> bool {
    match (expression, id) {
        (Expr::Identifier(a), AnyIdentifier::Identifier(b)) => a.name == b.name,
        (Expr::TemporaryIdentifier(a), AnyIdentifier::Temporary(b)) => a.id == b.id,
        _ => false,
    }
}

/// The call of the callback `id` in a statement of a loop's body.
fn call_in(statement: &mut Stmt, id: u32) -> Option<&mut Expr> {
    match statement {
        Stmt::Call(call) => callback_call(call, id),
        Stmt::VariableDeclaration(declaration) => callback_call(declaration.right.first_mut()?, id),
        Stmt::Assignment(assignment) => callback_call(assignment.right.first_mut()?, id),
        Stmt::If(branch) => callback_call(&mut branch.condition, id),
        _ => None,
    }
}

fn callback_call(expression: &mut Expr, id: u32) -> Option<&mut Expr> {
    match expression {
        Expr::Call(call) if matches!(&call.expression, Expr::TemporaryIdentifier(t) if t.id == id) => Some(expression),
        Expr::Binary(binary) => callback_call(&mut binary.left, id),
        Expr::Unary(unary) => callback_call(&mut unary.expression, id),
        _ => None,
    }
}

/// Leaves out the arguments after the first `count` where the expansion calls the callback `id`.
pub fn drop_arguments(statements: &mut [Stmt], id: u32, count: usize) {
    for statement in statements {
        let body = match statement {
            Stmt::For(the_loop) => &mut the_loop.statements,
            Stmt::NumericFor(the_loop) => &mut the_loop.statements,
            _ => continue,
        };
        if let Some(Expr::Call(call)) = body.first_mut().and_then(|first| call_in(first, id)) {
            call.args.truncate(count);
        }
    }
}

impl InlineCallback {
    /// Puts the callback in the place of its call in the loop, one of `statements` from `start` on. `grows`: the callback
    /// may add to the list.
    pub fn write(self, all: &mut Vec<Stmt>, start: usize, grows: bool) {
        let id = self.id.id;
        let calls_it = |statement: &mut Stmt| match statement {
            Stmt::For(the_loop) => the_loop.statements.first_mut().is_some_and(|first| call_in(first, id).is_some()),
            Stmt::NumericFor(the_loop) => {
                the_loop.statements.first_mut().is_some_and(|first| call_in(first, id).is_some())
            }
            _ => false,
        };
        let position =
            all[start..].iter_mut().position(calls_it).expect("the macro calls its callback in a loop") + start;
        if let Stmt::NumericFor(the_loop) = &mut all[position] {
            the_loop.statements = write_reduce(self.function, the_loop.statements.pop().expect("the call"));
            return;
        }
        let Stmt::For(the_loop) = &mut all[position] else { unreachable!() };
        let Some(AnyIdentifier::Temporary(value)) = the_loop.ids.last() else { panic!("the loop has a value") };
        let value = value.clone();
        let FunctionExpression { parameters, statements: mut body, .. } = self.function;
        let result = match body.last() {
            Some(Stmt::Return(_)) => match body.pop() {
                Some(Stmt::Return(last)) => last.expressions.into_iter().next(),
                _ => unreachable!(),
            },
            _ => None,
        };

        let mut parameters = parameters.into_iter();
        // `(_, i) => i < 2`: a name that says that nobody uses the value, but `filter` does
        let is_named_unused = |item: &AnyIdentifier| {
            matches!(item, AnyIdentifier::Identifier(id) if id.name.starts_with('_'))
                && !body
                    .iter()
                    .map(LuauNode::Stmt)
                    .chain(result.iter().map(LuauNode::Expr))
                    .any(|node| uses(node, item))
        };
        let mut loop_uses_value = false;
        for statement in &the_loop.statements[1..] {
            find_id(LuauNode::Stmt(statement), value.id, &mut loop_uses_value);
        }
        if let Stmt::If(branch) = &the_loop.statements[0] {
            for statement in &branch.statements {
                find_id(LuauNode::Stmt(statement), value.id, &mut loop_uses_value);
            }
        }
        if let Some(item) = parameters.next().filter(|item| !(loop_uses_value && is_named_unused(item))) {
            // the loop's own uses of the item (`filter`, `find`) are not in the callback
            let replacements = FxHashMap::from_iter([(value.id, Expr::from(item.clone()))]);
            for statement in &mut the_loop.statements {
                substitute_stmt(statement, &replacements);
            }
            *the_loop.ids.last_mut().expect("the loop has a value") = item;
        }
        if let Some(second) = parameters.next() {
            match &the_loop.ids[0] {
                AnyIdentifier::Temporary(key) if self.over == Over::Array => {
                    body.insert(0, create::local(second, Some(offset(key.clone().into(), -1.0))));
                }
                _ => the_loop.ids[0] = second,
            }
        }

        let first = &mut the_loop.statements[0];
        if matches!(first, Stmt::Call(_)) {
            the_loop.statements.remove(0);
            // `list.push(v)` ends in the length, which nothing takes
            let is_length = |value: &Expr| {
                matches!(value, Expr::Unary(unary)
                    if unary.operator == UnaryOperator::Len && unary.expression.is_any_identifier())
            };
            body.extend(result.filter(|result| !is_length(result)).into_iter().flat_map(wrap_expression_statement));
        } else {
            *call_in(first, id).expect("the call found above") = result.unwrap_or(Expr::Nil);
            if let Stmt::If(branch) = first {
                drop_comparison(&mut branch.condition);
                // `not (a == b)` of `every`
                if let Expr::Unary(not) = &mut branch.condition
                    && not.operator == UnaryOperator::Not
                {
                    branch.condition = negate(std::mem::replace(&mut not.expression, Expr::Nil));
                }
            }
        }
        body.append(&mut the_loop.statements);
        the_loop.statements = body;

        drop_unused_key(the_loop);
        if grows {
            let Stmt::For(the_loop) = all.remove(position) else { unreachable!() };
            all.splice(position..position, end_at_first_length(*the_loop));
        }
    }
}

/// `for _, value in list` where nothing uses the key.
pub fn drop_unused_key(the_loop: &mut ForStatement) {
    if let [AnyIdentifier::Temporary(key), _] = &the_loop.ids[..] {
        let mut uses_key = false;
        for statement in &the_loop.statements {
            find_id(LuauNode::Stmt(statement), key.id, &mut uses_key);
        }
        if !uses_key {
            the_loop.ids[0] = temp_id("").into();
        }
    }
}

fn find_id(node: LuauNode<'_>, id: u32, found: &mut bool) {
    *found |= matches!(node, LuauNode::Expr(Expr::TemporaryIdentifier(t)) if t.id == id);
    for_each_child(node, &mut |child| find_id(child, id, found));
}

fn uses(node: LuauNode<'_>, id: &AnyIdentifier) -> bool {
    let mut found = matches!(node, LuauNode::Expr(e) if is_reference(e, id));
    for_each_child(node, &mut |child| found = found || uses(child, id));
    found
}

/// `a == b == true` is `a == b`: a callback may return `nil`, but a comparison never does.
fn drop_comparison(condition: &mut Expr) {
    fn is_boolean(expression: &Expr) -> bool {
        match expression {
            Expr::True | Expr::False => true,
            Expr::Unary(unary) => unary.operator == UnaryOperator::Not,
            Expr::Binary(binary) => match binary.operator {
                BinaryOperator::And | BinaryOperator::Or => is_boolean(&binary.left) && is_boolean(&binary.right),
                BinaryOperator::Eq
                | BinaryOperator::Ne
                | BinaryOperator::Lt
                | BinaryOperator::Le
                | BinaryOperator::Gt
                | BinaryOperator::Ge => true,
                _ => false,
            },
            Expr::Parenthesized(inner) => is_boolean(&inner.expression),
            _ => false,
        }
    }
    if let Expr::Binary(binary) = condition
        && binary.operator == BinaryOperator::Eq
        && binary.right == Expr::True
        && is_boolean(&binary.left)
    {
        *condition = std::mem::replace(&mut binary.left, Expr::Nil);
    }
}

/// The body of the loop of `reduce`, from `result = callback(result, list[i], i - 1)` and the callback. Its first parameter
/// is the result itself, unless a function in it keeps the parameter or something else there has its name.
fn write_reduce(function: FunctionExpression, step: Stmt) -> Vec<Stmt> {
    let Stmt::Assignment(mut step) = step else { panic!("reduce assigns its result") };
    let Some(Expr::Call(call)) = step.right.pop() else { panic!("reduce calls its callback") };
    let FunctionExpression { parameters, mut statements, .. } = function;
    let result = step.left[0].clone();
    let mut value = match statements.last() {
        Some(Stmt::Return(_)) => match statements.pop() {
            Some(Stmt::Return(last)) => last.expressions.into_iter().next().unwrap_or(Expr::Nil),
            _ => unreachable!(),
        },
        _ => Expr::Nil,
    };

    // (the result last: its parameter can have the name of the list, which the item is read from)
    let mut body = Vec::new();
    let mut own_result = None;
    for (i, (parameter, argument)) in parameters.into_iter().zip(call.args).enumerate() {
        let is_free = |node| !is_kept_or_declared(node, &parameter, false);
        if i == 0 && statements.iter().map(LuauNode::Stmt).chain([LuauNode::Expr(&value)]).all(is_free) {
            replace_reference(&mut statements, &mut value, &parameter, &result);
        } else if i == 0 {
            own_result = Some(create::local(parameter, Some(argument)));
        } else {
            body.push(create::local(parameter, Some(argument)));
        }
    }
    body.extend(own_result);
    body.append(&mut statements);
    if value != result {
        body.push(assign_to(result, value));
    }
    body
}

/// `total += price` for `total = total + price`.
fn assign_to(target: Expr, value: Expr) -> Stmt {
    let is_target = |e: &Expr| match (e, &target) {
        (Expr::TemporaryIdentifier(a), Expr::TemporaryIdentifier(b)) => a.id == b.id,
        _ => false,
    };
    match value {
        Expr::Binary(binary) if is_target(&binary.left) => {
            let operator = match binary.operator {
                BinaryOperator::Add => AssignmentOperator::Add,
                BinaryOperator::Sub => AssignmentOperator::Sub,
                BinaryOperator::Mul => AssignmentOperator::Mul,
                BinaryOperator::Div => AssignmentOperator::Div,
                BinaryOperator::Concat => AssignmentOperator::Concat,
                _ => return create::assignment(target, AssignmentOperator::Assign, Expr::Binary(binary)),
            };
            create::assignment(target, operator, binary.right)
        }
        value => create::assignment(target, AssignmentOperator::Assign, value),
    }
}

/// A function uses the parameter, or something else is declared with its name.
fn is_kept_or_declared(node: LuauNode<'_>, parameter: &AnyIdentifier, in_function: bool) -> bool {
    let (found, is_function) = match node {
        LuauNode::Id(id) => (
            matches!((id, parameter), (AnyIdentifier::Identifier(a), AnyIdentifier::Identifier(b)) if a.name == b.name),
            false,
        ),
        LuauNode::Expr(Expr::Function(_)) | LuauNode::Stmt(Stmt::MethodDeclaration(_)) => (false, true),
        LuauNode::Stmt(Stmt::FunctionDeclaration(function)) => {
            (function.localize && is_reference(&function.name, parameter), true)
        }
        LuauNode::Expr(e) => (in_function && is_reference(e, parameter), false),
        _ => (false, false),
    };
    let mut found = found;
    for_each_child(node, &mut |child| {
        found = found || is_kept_or_declared(child, parameter, in_function || is_function);
    });
    found
}

fn replace_reference(statements: &mut [Stmt], value: &mut Expr, parameter: &AnyIdentifier, result: &Expr) {
    let mut last = [create::return_stmt(std::mem::replace(value, Expr::Nil))];
    let mut replace = |visit: Visit<'_>| {
        if let Visit::Expr(e) = visit
            && is_reference(e, parameter)
        {
            *e = result.clone();
        }
    };
    walk_statements(statements, &mut replace);
    walk_statements(&mut last, &mut replace);
    let [Stmt::Return(last)] = &mut last else { unreachable!() };
    *value = last.expressions.pop().expect("the value put there above");
}
