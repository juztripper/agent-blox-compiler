//! rbxts-rs: the function written as the callback of a list, set or map (`list.map((item) => item.price)`). roblox-ts
//! stores it and calls it for every item with the item, its index and the list. Here it is only given what it takes, and
//! a small one becomes the body of the loop: up to half the time in a live game, most for short lists. Luau inlines small
//! functions there itself, but still makes the function each time. A longer one gains nothing.

use rbxts_luau::evaluation::node::{LuauNode, for_each_child};
use rbxts_luau::{
    AnyIdentifier, BinaryOperator, CallExpression, ElseBody, Expr, FunctionExpression, Stmt, TemporaryIdentifier,
    UnaryOperator, create,
};
use rustc_hash::FxHashMap;
use tsrs_ast::{Kind, ModifierFlags, Node};
use tsrs_core::P;

use crate::classes::prereqs::temp_id;
use crate::classes::transform_state::TransformState;
use crate::nodes::statements::transform_return_statement::is_tuple_macro;
use crate::util::evaluation::facts::mark_constant_reference;
use crate::util::evaluation::substitute::substitute_stmt;
use crate::util::fold::negate;
use crate::util::offset::offset;
use crate::util::traversal::{has_syntactic_modifier, skip_downwards, skip_upwards};
use crate::util::types::get_first_defined_symbol;
use crate::util::wrap_expression_statement::wrap_expression_statement;

/// The methods whose expansion is a loop that calls the callback first: `for k, v in list` with `(v, k - 1, list)`,
/// `for k, v in map` with `(v, k, map)` and `for v in set` with `(v, v, set)`.
const LOOPS: [&str; 10] = [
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
    r#macro.is_some_and(|m| LOOPS.contains(&m.name) || matches!(m.name, "ReadonlyArray.reduce" | "Array.sort"))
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
        Expr::Function(function) if LOOPS.contains(&method) && !function.has_dot_dot_dot => {
            Some(function.parameters.len())
        }
        _ => None,
    }
}

/// Whether the callback of the call `node` to `method` adds values to the list that the method goes over: `list.push(…)`,
/// `list.unshift(…)`, `list.insert(…)` or `list[list.size()] = …`. JavaScript visits none of them.
pub fn adds_to_list(state: &mut TransformState<'_>, method: &str, node: P<Node>) -> bool {
    fn is_same(state: &mut TransformState<'_>, a: P<Node>, b: P<Node>) -> bool {
        let (a, b) = (skip_downwards(a), skip_downwards(b));
        match (a.kind(), b.kind()) {
            (Kind::ThisKeyword, Kind::ThisKeyword) => true,
            (Kind::Identifier, Kind::Identifier) => {
                a.text() == b.text()
                    && state.checker.get_symbol_at_location_exported(a)
                        == state.checker.get_symbol_at_location_exported(b)
            }
            (Kind::PropertyAccessExpression, Kind::PropertyAccessExpression) => {
                let (a, b) = (a.as_property_access_expression(), b.as_property_access_expression());
                a.name.text() == b.name.text() && is_same(state, a.expression, b.expression)
            }
            _ => false,
        }
    }
    /// `list.name(…)` with one of the names
    fn is_call_on(state: &mut TransformState<'_>, node: P<Node>, list: P<Node>, names: &[&str]) -> bool {
        let callee = match node.kind() {
            Kind::CallExpression => skip_downwards(node.expression().expect("a call has a callee")),
            _ => return false,
        };
        callee.kind() == Kind::PropertyAccessExpression
            && names.contains(&callee.as_property_access_expression().name.text())
            && is_same(state, callee.as_property_access_expression().expression, list)
    }
    fn any(node: P<Node>, is_it: &mut dyn FnMut(P<Node>) -> bool) -> bool {
        is_it(node) || node.for_each_child(&mut |child| any(child, is_it))
    }

    let (Some(callback), Some(callee)) = (node.arguments().first(), node.expression()) else { return false };
    let callback = skip_downwards(*callback);
    if !LOOPS.contains(&method)
        || !method.starts_with("ReadonlyArray.")
        || !matches!(callback.kind(), Kind::ArrowFunction | Kind::FunctionExpression)
        || !tsrs_ast::is_access_expression(skip_downwards(callee))
    {
        return false;
    }
    let list = skip_downwards(callee).expression().expect("an access has a receiver");
    any(callback, &mut |node| {
        if node.kind() == Kind::BinaryExpression {
            let assignment = node.as_binary_expression();
            let target = skip_downwards(assignment.left());
            return assignment.operator_token.kind() == Kind::EqualsToken
                && target.kind() == Kind::ElementAccessExpression
                && is_same(state, target.as_element_access_expression().expression, list)
                && any(target.as_element_access_expression().argument_expression, &mut |node| {
                    is_call_on(state, node, list, &["size"])
                });
        }
        is_call_on(state, node, list, &["push", "unshift", "insert"])
    })
}

/// Makes the loop of a method over `list` end with the values that the list has at its start: `for k = 1, #list do`.
/// A value can be gone by the time that the loop reads it.
pub fn end_at_first_length(statements: &mut [Stmt]) {
    for statement in statements {
        let Stmt::For(the_loop) = statement else { continue };
        let [AnyIdentifier::Temporary(key), AnyIdentifier::Temporary(value)] = &the_loop.ids[..] else { continue };
        let (key, value, list) = (key.clone(), value.clone(), the_loop.expression.clone());
        let mut body = vec![
            create::local(value.clone(), Some(create::computed_index(list.clone(), key.clone().into()))),
            create::if_stmt(
                create::binary(value.into(), BinaryOperator::Eq, Expr::Nil),
                vec![create::continue_stmt()],
                ElseBody::default(),
            ),
        ];
        body.append(&mut the_loop.statements);
        let length = create::unary(UnaryOperator::Len, list);
        *statement = create::numeric_for(key.into(), create::number(1.0), length, None, body);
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
    let most = if over == Over::Set { 1 } else { 2 };
    if function.parameters.len() > most || !is_small(function) {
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
/// does not write to, and with nothing that counts functions.
fn is_small(function: &FunctionExpression) -> bool {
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
    let mut state = Walk { parameters: &function.parameters, nodes: 0, fits: true };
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
    state.fits && state.nodes <= SMALL && last.is_none_or(|last| last.expressions.len() == 1)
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
        if let Stmt::For(the_loop) = statement
            && let Some(Expr::Call(call)) = the_loop.statements.first_mut().and_then(|first| call_in(first, id))
        {
            call.args.truncate(count);
        }
    }
}

impl InlineCallback {
    /// Puts the callback in the place of its call in the loop.
    pub fn write(self, statements: &mut [Stmt]) {
        let id = self.id.id;
        let the_loop = statements.iter_mut().find_map(|statement| match statement {
            Stmt::For(the_loop) => {
                the_loop.statements.first_mut().is_some_and(|first| call_in(first, id).is_some()).then_some(the_loop)
            }
            _ => None,
        });
        let the_loop = the_loop.expect("the macro calls its callback in a loop");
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
        if let Some(item) = parameters.next() {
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
}

fn find_id(node: LuauNode<'_>, id: u32, found: &mut bool) {
    *found |= matches!(node, LuauNode::Expr(Expr::TemporaryIdentifier(t)) if t.id == id);
    for_each_child(node, &mut |child| find_id(child, id, found));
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
