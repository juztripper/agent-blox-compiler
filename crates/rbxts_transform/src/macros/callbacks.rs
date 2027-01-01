//! rbxts-rs: the function written as the callback of a list, set or map (`list.map((item) => item.price)`). roblox-ts
//! stores it and calls it for every item with the item, its index and the list. Here it is only given what it takes, and
//! a small one becomes the body of the loop: up to half the time in a live game, most for short lists. Luau inlines small
//! functions there itself, but still makes the function each time. A longer one gains nothing.

use rbxts_luau::evaluation::node::{LuauNode, for_each_child};
use rbxts_luau::{
    AnyIdentifier, AssignmentOperator, BinaryOperator, CallExpression, ElseBody, Expr, ForStatement,
    FunctionExpression, IfStatement, Stmt, TemporaryIdentifier, UnaryOperator, create,
};
use rustc_hash::FxHashMap;
use tsrs_ast::{Kind, ModifierFlags, Node};
use tsrs_core::P;

use crate::classes::prereqs::temp_id;
use crate::classes::transform_state::TransformState;
use crate::nodes::statements::transform_return_statement::is_tuple_macro;
use crate::plugins::luau_walk::{Visit, walk_statements};
use crate::util::evaluation::facts::mark_constant_reference;
use crate::util::evaluation::substitute::substitute_stmt;
use crate::util::fold::negate;
use crate::util::offset::offset;
use crate::util::traversal::{get_ancestor, has_syntactic_modifier, is_function_like, skip_downwards, skip_upwards};
use crate::util::types::get_first_defined_symbol;
use crate::util::wrap_expression_statement::{create_effect_if, wrap_expression_statement};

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
pub const REDUCE: &str = "ReadonlyArray.reduce";

/// The function goes on when its call is over: it is `async` or a generator.
pub fn goes_on_later(function: P<Node>) -> bool {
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

/// The callback is nothing but a value: `(item) => <textlabel … />`, also with a `return`.
pub fn is_one_value(callback: P<Node>) -> bool {
    let callback = skip_downwards(callback);
    callback.kind() == Kind::ArrowFunction
        && callback.body().is_some_and(|body| {
            body.kind() != Kind::Block || matches!(body.statements(), [only] if only.kind() == Kind::ReturnStatement)
        })
}

/// The function around `node`, or the file, has so many variables that those of a callback could be too many: a function
/// may have 200.
pub fn is_in_long_function(state: &mut TransformState<'_>, node: P<Node>) -> bool {
    fn count(node: P<Node>, variables: &mut usize) {
        *variables += usize::from(matches!(
            node.kind(),
            Kind::VariableDeclaration
                | Kind::BindingElement
                | Kind::Parameter
                | Kind::FunctionDeclaration
                | Kind::ClassDeclaration
                | Kind::ImportSpecifier
        ));
        if !is_function_like(node) && !tsrs_ast::is_class_like(node) {
            node.for_each_child(&mut |child| {
                count(child, variables);
                false
            });
        }
    }
    let around = |a: P<Node>| is_function_like(a) || a.kind() == Kind::SourceFile;
    let function = node.parent().and_then(|parent| get_ancestor(parent, around)).expect("a node is in a file");
    *state.is_long_function.entry(function).or_insert_with(|| {
        let mut variables = 0;
        function.for_each_child(&mut |child| {
            count(child, &mut variables);
            false
        });
        variables > 150
    })
}

/// Takes a callback that is small, or one value (`is_one_value`), out of the operands of the macro `method`, for
/// [`InlineCallback::write`] once the macro is expanded.
pub fn take_small(method: &str, callback: &mut Expr, is_one_value: bool) -> Option<InlineCallback> {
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
    if function.native
        || function.parameters.len() > most
        || !fits_in_loop(function, written, if is_one_value { usize::MAX } else { SMALL })
    {
        return None;
    }
    let id = temp_id("callback");
    let mut stand_in = Expr::TemporaryIdentifier(id.clone());
    mark_constant_reference(&mut stand_in);
    let Expr::Function(function) = std::mem::replace(callback, stand_in) else { unreachable!() };
    Some(InlineCallback { over, id, function: *function })
}

/// `error(message, 2)`, `debug.info(1, "l")`: what it does depends on the functions around it, so none may go missing.
pub fn counts_functions(call: &CallExpression) -> bool {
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

/// Whether the function can stand in a loop: of at most `size` nodes, with no `return` in a loop of its own, with
/// parameters that it does not write to (but for the first `written`), and with nothing that counts functions.
fn fits_in_loop(function: &FunctionExpression, written: usize, size: usize) -> bool {
    struct Walk<'a> {
        parameters: &'a [AnyIdentifier],
        size: usize,
        nodes: usize,
        fits: bool,
    }
    #[derive(Clone, Copy, PartialEq)]
    enum In {
        Callback,
        Loop,
        Function,
    }
    fn walk(node: LuauNode<'_>, walk_state: &mut Walk<'_>, inside: In) {
        walk_state.nodes += 1;
        match node {
            LuauNode::Stmt(Stmt::Return(node)) if inside != In::Function => {
                walk_state.fits &= inside == In::Callback && node.expressions.len() <= 1;
            }
            LuauNode::Expr(Expr::Call(call)) if counts_functions(call) => walk_state.fits = false,
            LuauNode::Stmt(Stmt::Assignment(assignment)) => {
                let is_parameter = |target: &Expr| walk_state.parameters.iter().any(|p| is_reference(target, p));
                if assignment.left.iter().any(is_parameter) {
                    walk_state.fits = false;
                }
            }
            _ => {}
        }
        let inside = match node {
            LuauNode::Expr(Expr::Function(_))
            | LuauNode::Stmt(Stmt::FunctionDeclaration(_) | Stmt::MethodDeclaration(_)) => In::Function,
            LuauNode::Stmt(Stmt::While(_) | Stmt::Repeat(_) | Stmt::For(_) | Stmt::NumericFor(_))
                if inside == In::Callback =>
            {
                In::Loop
            }
            _ => inside,
        };
        if walk_state.fits && walk_state.nodes <= walk_state.size {
            for_each_child(node, &mut |child| walk(child, walk_state, inside));
        }
    }
    let parameters = &function.parameters[written.min(function.parameters.len())..];
    let mut state = Walk { parameters, size, nodes: 0, fits: true };
    let (last, rest) = match function.statements.split_last() {
        Some((Stmt::Return(last), rest)) => (&last.expressions[..], rest),
        _ => (&[][..], &function.statements[..]),
    };
    for statement in rest {
        walk(LuauNode::Stmt(statement), &mut state, In::Callback);
    }
    for value in last {
        walk(LuauNode::Expr(value), &mut state, In::Callback);
    }
    // `filter` takes the item where the callback returns, which another variable with its name would hide there
    let hides_item = || {
        function.parameters.first().is_some_and(|item| {
            rest.iter().any(has_return)
                && rest.iter().any(|statement| is_kept_or_declared(LuauNode::Stmt(statement), item, false, false))
        })
    };
    state.fits && state.nodes <= size && last.len() <= 1 && !hides_item()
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
    /// Puts the callback in the place of its call in the loop, one of `statements` from `start` on. `grows`: the loop
    /// first tests whether the callback added to the list.
    pub fn write(self, all: &mut [Stmt], start: usize, grows: bool) {
        let id = self.id.id;
        let calls_it = |statement: &mut Stmt| match statement {
            Stmt::For(the_loop) => {
                let first = the_loop.statements.get_mut(usize::from(grows));
                first.is_some_and(|first| call_in(first, id).is_some())
            }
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
        let is_new = grows.then(|| the_loop.statements.remove(0));
        let Some(AnyIdentifier::Temporary(value)) = the_loop.ids.last() else { panic!("the loop has a value") };
        let value = value.clone();
        let FunctionExpression { parameters, statements: mut body, .. } = self.function;
        let mut parameters = parameters.into_iter();
        // `(_, i) => i < 2`: a name that says that nobody uses the value, but `filter` does
        let is_named_unused = |item: &AnyIdentifier| {
            matches!(item, AnyIdentifier::Identifier(id) if id.name.starts_with('_'))
                && !body.iter().any(|statement| uses(LuauNode::Stmt(statement), item))
        };
        let taken = match &the_loop.statements[0] {
            Stmt::If(branch) => &branch.statements[..],
            _ => &[],
        };
        let mut own_statements = the_loop.statements[1..].iter().chain(taken);
        let loop_uses_value = own_statements.any(|statement| count_uses(LuauNode::Stmt(statement), value.id) > 0);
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

        let step = std::mem::take(&mut the_loop.statements);
        let mut body = end_round(body, &|value| take_value(&step, id, value));
        body.splice(..0, is_new);
        the_loop.statements = body;

        drop_unused_key(the_loop);
    }
}

/// The statements of a loop for a `value` that its callback `id` returns. `step` calls the callback first.
fn take_value(step: &[Stmt], id: u32, value: Expr) -> Vec<Stmt> {
    let mut step = step.to_vec();
    match &mut step[0] {
        Stmt::Call(_) => {
            // `list.push(v)` ends in the length, which nothing takes
            let is_length = matches!(&value, Expr::Unary(unary)
                if unary.operator == UnaryOperator::Len && unary.expression.is_any_identifier());
            if is_length { Vec::new() } else { wrap_expression_statement(value) }
        }
        // `map` and `mapFiltered`
        Stmt::Assignment(_) | Stmt::VariableDeclaration(_) if value == Expr::Nil => Vec::new(),
        Stmt::If(_) => {
            let Stmt::If(mut branch) = step.remove(0) else { unreachable!() };
            *callback_call(&mut branch.condition, id).expect("the loop tests what the callback returns") = value;
            drop_comparison(&mut branch.condition);
            match known_condition(&branch.condition) {
                Some(true) => return branch.statements,
                Some(false) => return Vec::new(),
                None => {}
            }
            // `not (a == b)` of `every`
            if let Expr::Unary(not) = &mut branch.condition
                && not.operator == UnaryOperator::Not
            {
                branch.condition = negate(std::mem::replace(&mut not.expression, Expr::Nil));
            }
            vec![Stmt::If(branch)]
        }
        first => {
            *call_in(first, id).expect("the loop calls the callback") = value;
            step
        }
    }
}

fn known_condition(condition: &Expr) -> Option<bool> {
    match condition {
        Expr::True => Some(true),
        Expr::False | Expr::Nil => Some(false),
        Expr::Unary(not) if not.operator == UnaryOperator::Not => known_condition(&not.expression).map(|value| !value),
        // (`nil == true`)
        Expr::Binary(binary) if binary.operator == BinaryOperator::Eq && binary.right == Expr::True => {
            (binary.left == Expr::Nil).then_some(false)
        }
        _ => None,
    }
}

/// A list of statements goes on after its last.
fn goes_on(statements: &[Stmt]) -> bool {
    fn if_goes_on(branch: &IfStatement) -> bool {
        goes_on(&branch.statements)
            || match &branch.else_body {
                ElseBody::If(next) => if_goes_on(next),
                ElseBody::Block(statements) => goes_on(statements),
            }
    }
    match statements.iter().rfind(|statement| !matches!(statement, Stmt::Comment(_))) {
        Some(Stmt::Return(_)) => false,
        Some(Stmt::If(branch)) => if_goes_on(branch),
        Some(Stmt::Do(block)) => goes_on(&block.statements),
        _ => true,
    }
}

/// The body of a callback as that of its loop: `take` makes the statements for each value that it returns, and a
/// `continue` ends the round where more would come.
fn end_round(body: Vec<Stmt>, take: &dyn Fn(Expr) -> Vec<Stmt>) -> Vec<Stmt> {
    fn end(statements: Vec<Stmt>, take: &dyn Fn(Expr) -> Vec<Stmt>) -> Vec<Stmt> {
        let end_one = |statement| match statement {
            Stmt::Return(node) => {
                let mut taken = take(node.expressions.into_iter().next().unwrap_or(Expr::Nil));
                if !matches!(taken.last(), Some(Stmt::Break)) {
                    taken.push(create::continue_stmt());
                }
                taken
            }
            Stmt::If(branch) => vec![Stmt::If(Box::new(end_if(*branch, take)))],
            Stmt::Do(mut block) => {
                block.statements = end(block.statements, take);
                vec![Stmt::Do(block)]
            }
            statement => vec![statement],
        };
        statements.into_iter().flat_map(end_one).collect()
    }
    fn end_if(branch: IfStatement, take: &dyn Fn(Expr) -> Vec<Stmt>) -> IfStatement {
        IfStatement {
            condition: branch.condition,
            statements: end(branch.statements, take),
            else_body: match branch.else_body {
                ElseBody::If(next) => ElseBody::If(Box::new(end_if(*next, take))),
                ElseBody::Block(statements) => ElseBody::Block(end(statements, take)),
            },
        }
    }
    let falls_through = goes_on(&body);
    let mut result = end(body, take);
    if falls_through {
        result.extend(take(Expr::Nil));
    }
    drop_last_continue(&mut result);
    result
}

/// Leaves out each `continue` that nothing comes after in the round.
fn drop_last_continue(statements: &mut Vec<Stmt>) {
    fn in_if(branch: IfStatement) -> Vec<Stmt> {
        let IfStatement { condition, mut statements, else_body } = branch;
        drop_last_continue(&mut statements);
        let otherwise = match else_body {
            ElseBody::If(next) => in_if(*next),
            ElseBody::Block(mut statements) => {
                drop_last_continue(&mut statements);
                statements
            }
        };
        create_effect_if(condition, statements, otherwise)
    }
    let Some(last) = statements.iter().rposition(|statement| !matches!(statement, Stmt::Comment(_))) else { return };
    match &mut statements[last] {
        Stmt::Continue => {
            statements.remove(last);
            // (`return` after a `return` whose value needed nothing)
            drop_last_continue(statements);
        }
        Stmt::Do(block) => drop_last_continue(&mut block.statements),
        Stmt::If(branch) => {
            let branch = std::mem::replace(
                &mut **branch,
                IfStatement { condition: Expr::Nil, statements: Vec::new(), else_body: ElseBody::default() },
            );
            statements.splice(last..=last, in_if(branch));
        }
        _ => {}
    }
}

/// `statement` returns from the function that it is in.
fn has_return(statement: &Stmt) -> bool {
    fn find(node: LuauNode<'_>, found: &mut bool) {
        match node {
            LuauNode::Stmt(Stmt::Return(_)) => *found = true,
            LuauNode::Expr(_) | LuauNode::Stmt(Stmt::FunctionDeclaration(_) | Stmt::MethodDeclaration(_)) => {}
            node => for_each_child(node, &mut |child| find(child, found)),
        }
    }
    let mut found = false;
    find(LuauNode::Stmt(statement), &mut found);
    found
}

/// `for _, value in list` where nothing uses the key.
pub fn drop_unused_key(the_loop: &mut ForStatement) {
    if let [AnyIdentifier::Temporary(key), _] = &the_loop.ids[..]
        && the_loop.statements.iter().all(|statement| count_uses(LuauNode::Stmt(statement), key.id) == 0)
    {
        the_loop.ids[0] = temp_id("").into();
    }
}

/// How many times the temporary `id` is read or written.
pub fn count_uses(node: LuauNode<'_>, id: u32) -> usize {
    let mut count = usize::from(matches!(node, LuauNode::Expr(Expr::TemporaryIdentifier(t)) if t.id == id));
    for_each_child(node, &mut |child| count += count_uses(child, id));
    count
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

    // (the result last: its parameter can have the name of the list, which the item is read from)
    let mut body = Vec::new();
    let mut own_result = None;
    for (i, (parameter, argument)) in parameters.into_iter().zip(call.args).enumerate() {
        let is_free = |statement| !is_kept_or_declared(LuauNode::Stmt(statement), &parameter, true, false);
        if i == 0 && statements.iter().all(is_free) {
            walk_statements(&mut statements, &mut |visit| {
                if let Visit::Expr(e) = visit
                    && is_reference(e, &parameter)
                {
                    *e = result.clone();
                }
            });
        } else if i == 0 {
            own_result = Some(create::local(parameter, Some(argument)));
        } else if statements.iter().any(|statement| uses(LuauNode::Stmt(statement), &parameter)) {
            body.push(create::local(parameter, Some(argument)));
        }
    }
    body.extend(own_result);
    body.extend(end_round(statements, &|value| {
        if value == result { Vec::new() } else { vec![assign_to(result.clone(), value)] }
    }));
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

/// Something is declared with the name of the parameter, or a function uses it if that counts too (`kept`).
fn is_kept_or_declared(node: LuauNode<'_>, parameter: &AnyIdentifier, kept: bool, in_function: bool) -> bool {
    let (found, is_function) = match node {
        LuauNode::Id(id) => (
            matches!((id, parameter), (AnyIdentifier::Identifier(a), AnyIdentifier::Identifier(b)) if a.name == b.name),
            false,
        ),
        LuauNode::Expr(Expr::Function(_)) | LuauNode::Stmt(Stmt::MethodDeclaration(_)) => (false, true),
        LuauNode::Stmt(Stmt::FunctionDeclaration(function)) => {
            (function.localize && is_reference(&function.name, parameter), true)
        }
        LuauNode::Expr(e) => (kept && in_function && is_reference(e, parameter), false),
        _ => (false, false),
    };
    let mut found = found;
    for_each_child(node, &mut |child| {
        found = found || is_kept_or_declared(child, parameter, kept, in_function || is_function);
    });
    found
}
