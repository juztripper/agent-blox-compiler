//! rbxts-rs: list methods whose callback adds values to the list. JavaScript visits none of them, while a Luau loop over
//! the list does, which may never end. Such a loop ends at the length that the list has at its start.

use std::rc::Rc;

use rbxts_luau::{AnyIdentifier, BinaryOperator, ElseBody, Expr, ForStatement, Stmt, UnaryOperator, create};
use rustc_hash::FxHashSet;
use tsrs_ast::{Kind, Node, NodeFlags, Symbol};
use tsrs_core::P;

use super::callbacks::LOOPS;
use crate::classes::prereqs::temp_id;
use crate::classes::transform_state::TransformState;
use crate::util::traversal::{is_ancestor_of, is_function_like, skip_downwards, source_file_of};

/// What a function of this file does to lists when it is called.
pub struct Growth {
    /// The variables and properties whose lists it adds to.
    lists: Vec<P<Symbol>>,
    /// The functions of this file that it calls.
    calls: Vec<P<Node>>,
}

/// The property or variable that holds the value of `node`, also where a constant only names it: `items` in
/// `const { items } = this` and in `const items = this.items` is the property.
fn holder(state: &mut TransformState<'_>, node: P<Node>) -> Option<P<Symbol>> {
    let node = skip_downwards(node);
    let symbol = match node.kind() {
        Kind::PropertyAccessExpression => {
            return state.checker.get_symbol_at_location_exported(node.as_property_access_expression().name);
        }
        Kind::Identifier => state.checker.get_symbol_at_location_exported(node)?,
        _ => return None,
    };
    let Some(declaration) = symbol.value_declaration() else { return Some(symbol) };
    let named = match declaration.kind() {
        Kind::VariableDeclaration if is_constant(declaration) => {
            let value = declaration.as_variable_declaration().initializer().map(skip_downwards);
            value.filter(|&value| value != node).and_then(|value| holder(state, value))
        }
        Kind::BindingElement => {
            let element = declaration.as_binding_element();
            let pattern = declaration.parent().expect("an element is in a pattern");
            let name = element.property_name().or(declaration.name()).filter(|name| name.kind() == Kind::Identifier);
            let is_property = pattern.kind() == Kind::ObjectBindingPattern && element.dot_dot_dot_token().is_none();
            name.filter(|_| is_property).and_then(|name| {
                let t = state.checker.get_type_at_location(pattern);
                state.checker.get_property_of_type_exported(t, name.text())
            })
        }
        _ => None,
    };
    Some(named.unwrap_or(symbol))
}

fn is_constant(declaration: P<Node>) -> bool {
    declaration.parent().is_some_and(|list| list.flags().intersects(NodeFlags::Const))
}

/// The same variable or property. That of a generic class or interface has a symbol for each type.
fn is_same_holder(a: P<Symbol>, b: P<Symbol>) -> bool {
    a == b || a.value_declaration().is_some_and(|declaration| b.value_declaration() == Some(declaration))
}

/// The two expressions can be the same list. `this.items` and `other.items` are taken for two, but `items` for either.
fn can_be_same(state: &mut TransformState<'_>, a: P<Node>, b: P<Node>) -> bool {
    let (a, b) = (skip_downwards(a), skip_downwards(b));
    match (a.kind(), b.kind()) {
        (Kind::ThisKeyword, Kind::ThisKeyword) => true,
        (Kind::PropertyAccessExpression, Kind::PropertyAccessExpression) => {
            let (a, b) = (a.as_property_access_expression(), b.as_property_access_expression());
            a.name.text() == b.name.text() && can_be_same(state, a.expression, b.expression)
        }
        (Kind::Identifier, _) | (_, Kind::Identifier) => match (holder(state, a), holder(state, b)) {
            (Some(a), Some(b)) => is_same_holder(a, b),
            _ => false,
        },
        _ => false,
    }
}

/// The list that `node` may add a value to: `list.push(…)`, `list.unshift(…)`, `list.insert(…)` or `list[index] = …`,
/// and the index.
fn grown_list(node: P<Node>) -> Option<(P<Node>, Option<P<Node>>)> {
    match node.kind() {
        Kind::CallExpression => {
            let callee = skip_downwards(node.expression().expect("a call has a callee"));
            (callee.kind() == Kind::PropertyAccessExpression)
                .then(|| callee.as_property_access_expression())
                .filter(|callee| matches!(callee.name.text(), "push" | "unshift" | "insert"))
                .map(|callee| (callee.expression, None))
        }
        Kind::BinaryExpression => {
            let assignment = node.as_binary_expression();
            let target = skip_downwards(assignment.left());
            (tsrs_ast::is_assignment_operator(assignment.operator_token.kind())
                && target.kind() == Kind::ElementAccessExpression)
                .then(|| target.as_element_access_expression())
                .map(|target| (target.expression, Some(target.argument_expression)))
        }
        _ => None,
    }
}

/// The function of this file that `callee` names: another file can change without this one being compiled again.
fn function_named(state: &mut TransformState<'_>, callee: P<Node>) -> Option<P<Node>> {
    let callee = skip_downwards(callee);
    let name = match callee.kind() {
        Kind::Identifier => callee,
        Kind::PropertyAccessExpression => callee.as_property_access_expression().name,
        _ => return None,
    };
    let declarations = state.checker.get_symbol_at_location_exported(name)?.declarations();
    let function = declarations.iter().find_map(|&declaration| {
        if is_function_like(declaration) {
            return Some(declaration).filter(|function| function.body().is_some());
        }
        // (other kinds of declarations can't be asked for a value)
        let value = match declaration.kind() {
            Kind::VariableDeclaration | Kind::PropertyDeclaration | Kind::PropertyAssignment => {
                declaration.initializer()
            }
            _ => None,
        };
        value.map(skip_downwards).filter(|value| matches!(value.kind(), Kind::ArrowFunction | Kind::FunctionExpression))
    })?;
    (source_file_of(function) == state.source_file).then_some(function)
}

fn any(node: P<Node>, is_it: &mut dyn FnMut(P<Node>) -> bool) -> bool {
    is_it(node) || node.for_each_child(&mut |child| any(child, is_it))
}

fn growth(state: &mut TransformState<'_>, function: P<Node>) -> Rc<Growth> {
    if let Some(growth) = state.growth_by_function.get(&function) {
        return Rc::clone(growth);
    }
    let mut growth = Growth { lists: Vec::new(), calls: Vec::new() };
    any(function, &mut |node| {
        if let Some((list, _)) = grown_list(node) {
            growth.lists.extend(holder(state, list));
        }
        if node.kind() == Kind::CallExpression {
            let callee = node.expression().expect("a call has a callee");
            growth.calls.extend(function_named(state, callee));
        }
        false
    });
    let growth = Rc::new(growth);
    state.growth_by_function.insert(function, Rc::clone(&growth));
    growth
}

/// A call of `function`, or of what it calls in this file, may add values to a list that `list` holds.
fn function_adds_to(
    state: &mut TransformState<'_>,
    function: P<Node>,
    list: P<Symbol>,
    seen: &mut FxHashSet<P<Node>>,
) -> bool {
    if !seen.insert(function) {
        return false;
    }
    let growth = growth(state, function);
    growth.lists.iter().any(|&grown| is_same_holder(grown, list))
        || growth.calls.iter().any(|&called| function_adds_to(state, called, list, seen))
}

/// `callee` is a function that the item of the list is or holds, not a method: `listeners.forEach((run) => run())`. It
/// can do anything.
fn is_kept_function(state: &mut TransformState<'_>, callee: P<Node>, item: P<Node>) -> bool {
    let callee = skip_downwards(callee);
    let mut root = callee;
    while root.kind() == Kind::PropertyAccessExpression {
        root = skip_downwards(root.as_property_access_expression().expression);
    }
    if root.kind() != Kind::Identifier {
        return false;
    }
    let is_of_item = state.checker.get_symbol_at_location_exported(root).and_then(|symbol| symbol.value_declaration());
    if is_of_item.is_none_or(|declaration| !is_ancestor_of(item, declaration)) {
        return false;
    }
    if callee == root {
        return true;
    }
    let name = callee.as_property_access_expression().name;
    state.checker.get_symbol_at_location_exported(name).and_then(|property| property.value_declaration()).is_some_and(
        |declaration| {
            matches!(
                declaration.kind(),
                Kind::PropertySignature | Kind::PropertyDeclaration | Kind::PropertyAssignment | Kind::Parameter
            )
        },
    )
}

/// Whether the callback of the call `node` to `method` may add values to the list that the method goes over: it does so
/// itself, calls a function of this file that does, or calls what the list holds. A method of another file, and another
/// variable for the same list, aren't seen.
pub fn adds_to_list(state: &mut TransformState<'_>, method: &str, node: P<Node>) -> bool {
    let (Some(&callback), Some(callee)) = (node.arguments().first(), node.expression()) else { return false };
    let callee = skip_downwards(callee);
    if !LOOPS.contains(&method) || !method.starts_with("ReadonlyArray.") || !tsrs_ast::is_access_expression(callee) {
        return false;
    }
    let list = skip_downwards(callee.expression().expect("an access has a receiver"));
    let holder = holder(state, list);
    let mut seen = FxHashSet::default();
    let callback = skip_downwards(callback);
    if !matches!(callback.kind(), Kind::ArrowFunction | Kind::FunctionExpression) {
        let function = function_named(state, callback);
        return holder.zip(function).is_some_and(|(list, function)| function_adds_to(state, function, list, &mut seen));
    }

    let item = callback.parameters().first().copied();
    let index = callback.parameters().get(1).and_then(|parameter| parameter.name());
    any(callback, &mut |node| {
        if let Some((grown, at)) = grown_list(node) {
            // `list[i] = …` with the index of the item
            let is_item = at.zip(index).is_some_and(|(at, index)| {
                let at = skip_downwards(at);
                at.kind() == Kind::Identifier
                    && at.text() == index.text()
                    && state.checker.get_symbol_at_location_exported(at)
                        == state.checker.get_symbol_at_location_exported(index)
            });
            if !is_item && can_be_same(state, grown, list) {
                return true;
            }
        }
        if node.kind() != Kind::CallExpression {
            return false;
        }
        let callee = node.expression().expect("a call has a callee");
        if item.is_some_and(|item| is_kept_function(state, callee, item)) {
            return true;
        }
        let called = function_named(state, callee);
        holder.zip(called).is_some_and(|(list, called)| function_adds_to(state, called, list, &mut seen))
    })
}

/// Reading `list` a second time gives the same table.
fn is_steady(list: &Expr) -> bool {
    match list {
        Expr::TemporaryIdentifier(_) => true,
        Expr::Identifier(id) => {
            id.facts.is_constant() || id.facts.binding().is_some_and(|binding| !binding.written_by_closure)
        }
        _ => false,
    }
}

/// The loop of a method over a list, ending with the values that the list has at its start: `for k = 1, #list do`. A value
/// can be gone by the time that the loop reads it.
pub fn end_at_first_length(the_loop: ForStatement) -> Vec<Stmt> {
    let ForStatement { ids, expression, mut statements } = the_loop;
    let mut ids = ids.into_iter();
    let (Some(AnyIdentifier::Temporary(key)), Some(value)) = (ids.next(), ids.next()) else {
        panic!("a loop over a list has a key and a value")
    };
    let key = if key.name.is_empty() { temp_id("k") } else { key };
    let mut result = Vec::new();
    let list = if is_steady(&expression) {
        expression
    } else {
        let list = temp_id("list");
        result.push(create::local(list.clone(), Some(expression)));
        list.into()
    };
    let mut body = vec![
        create::local(value.clone(), Some(create::computed_index(list.clone(), key.clone().into()))),
        create::if_stmt(
            create::binary(value.into(), BinaryOperator::Eq, Expr::Nil),
            vec![create::continue_stmt()],
            ElseBody::default(),
        ),
    ];
    body.append(&mut statements);
    let length = create::unary(UnaryOperator::Len, list);
    result.push(create::numeric_for(key.into(), create::number(1.0), length, None, body));
    result
}
