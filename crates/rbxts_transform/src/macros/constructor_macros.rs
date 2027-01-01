//! `macros/constructorMacros.ts`

use rbxts_luau::evaluation::node::LuauNode;
use rbxts_luau::{AnyIdentifier, AssignmentOperator, BinaryOperator, ElseBody, Expr, Stmt, create, globals};
use tsrs_ast::{Kind, Node, NodeFlags};
use tsrs_core::P;

use crate::classes::prereqs::{Prereqs, temp_id};
use crate::classes::transform_state::TransformState;
use crate::macros::callbacks::{count_uses, drop_unused_key};
use crate::macros::types::ConstructorMacro;
use crate::nodes::expressions::transform_expression::transform_expression;
use crate::util::ensure_transform_order::{ensure_transform_order, transform_arguments};
use crate::util::evaluation::effects::{effects_commute, get_effects, is_late_read};
use crate::util::pointer::{assign_to_map_pointer, create_map_pointer};
use crate::util::traversal::{is_ancestor_of, references_in, skip_downwards, skip_upwards};
use crate::util::value_to_id_str::value_to_id_str;

fn wrap_weak(state: &mut TransformState<'_>, prereqs: &mut Prereqs, node: P<Node>, r#macro: ConstructorMacro) -> Expr {
    create::call(
        globals::setmetatable(),
        vec![r#macro(state, prereqs, node), create::map([(globals::strings::__mode(), globals::strings::k())])],
    )
}

fn array_constructor(state: &mut TransformState<'_>, prereqs: &mut Prereqs, node: P<Node>) -> Expr {
    let arguments = node.arguments();
    if !arguments.is_empty() {
        let args = transform_arguments(state, prereqs, arguments);
        return create::call(globals::table::create(), args);
    }
    create::array(Vec::new())
}

fn set_constructor(state: &mut TransformState<'_>, prereqs: &mut Prereqs, node: P<Node>) -> Expr {
    let Some(&arg) = node.arguments().first() else {
        return create::set(Vec::new());
    };
    // spreads cause prereq array, which cannot be optimised like this
    if arg.kind() == Kind::ArrayLiteralExpression && !arg.elements().iter().any(|e| e.kind() == Kind::SpreadElement) {
        create::set(ensure_transform_order(state, prereqs, arg.elements()))
    } else {
        let id = prereqs.push_to_var(create::set(Vec::new()), "set");
        let value_id = temp_id("v");
        let ids = vec![temp_id("").into(), value_id.clone().into()];
        let mut list = Prereqs::new();
        let expression = transform_expression(state, &mut list, arg);
        let may_be_nil = may_map_to_nil(state, arg);
        let is_filled = fill_from_map(&mut list.statements, &expression, |value| {
            let add = |value: Expr| {
                let target = create::computed_index(id.clone(), value);
                create::assignment(target, AssignmentOperator::Assign, create::bool(true))
            };
            if !may_be_nil {
                return Ok(vec![add(value)]);
            }
            // a `nil` is no key. In the list it was a gap, which the loop over it left out
            let mut body = Prereqs::new();
            let name = value_to_id_str(&value);
            let value = body.push_to_var_if_non_id(value, if name.is_empty() { "value" } else { &name });
            let exists = create::binary(value.clone(), BinaryOperator::Ne, create::nil());
            body.push(create::if_stmt(exists, vec![add(value)], ElseBody::default()));
            Ok(body.statements)
        });
        prereqs.push_list(list.statements);
        if is_filled {
            return id;
        }
        prereqs.push(create::for_in(
            ids,
            expression,
            vec![create::assignment(
                create::computed_index(id.clone(), value_id.into()),
                AssignmentOperator::Assign,
                create::bool(true),
            )],
        ));
        id
    }
}

/// rbxts-rs: `new Map(list.map((item) => [key, value]))` and `new Set(list.map(…))`: the loop of `map` fills the new map or
/// set itself, without a list between them. `statements` make the list `result`. `fill` makes the statements for a value,
/// or gives the value back if it can't.
fn fill_from_map(
    statements: &mut Vec<Stmt>,
    result: &Expr,
    fill: impl FnOnce(Expr) -> Result<Vec<Stmt>, Expr>,
) -> bool {
    let Expr::TemporaryIdentifier(result) = result else { return false };
    let is_header = |statement: &Stmt| matches!(statement, Stmt::Comment(text) if text == " ▼ ReadonlyArray.map ▼");
    let Some(header) = statements.iter().rposition(is_header) else { return false };
    // (`before`: `local _last = …`, if the callback could add to the list that it goes over)
    let [_, Stmt::VariableDeclaration(list), before @ .., Stmt::For(the_loop), Stmt::Comment(_)] =
        &mut statements[header..]
    else {
        return false;
    };
    if !matches!(before, [] | [Stmt::VariableDeclaration(_)]) {
        return false;
    }
    if !matches!(&list.left[..], [AnyIdentifier::Temporary(id)] if id.id == result.id) {
        return false;
    }
    // (a callback with several `return`s sets it in several places)
    if the_loop.statements.iter().map(|statement| count_uses(LuauNode::Stmt(statement), result.id)).sum::<usize>() != 1
    {
        return false;
    }
    let Some(Stmt::Assignment(last)) = the_loop.statements.last_mut() else { return false };
    let is_result = |e: &Expr| matches!(e, Expr::TemporaryIdentifier(id) if id.id == result.id);
    if !matches!(&last.left[..], [Expr::ComputedIndex(target)] if is_result(&target.expression)) {
        return false;
    }
    match fill(last.right.pop().expect("an assignment has a value")) {
        Ok(filled) => {
            the_loop.statements.pop();
            the_loop.statements.extend(filled);
            drop_unused_key(the_loop);
        }
        Err(value) => {
            last.right.push(value);
            return false;
        }
    }
    // the comments and the list
    statements.pop();
    statements.drain(header..header + 2);
    true
}

/// The callback of `list.map(…)`, the value `node`, may give `nil` for an item. Its type is no proof: saved data misses
/// fields, and `names[id]` finds nothing. Only what makes a value of its own, and the item itself, is one for sure.
fn may_map_to_nil(state: &mut TransformState<'_>, node: P<Node>) -> bool {
    fn is_value(state: &mut TransformState<'_>, value: P<Node>, callback: P<Node>) -> bool {
        let value = skip_downwards(value);
        match value.kind() {
            Kind::NumericLiteral
            | Kind::StringLiteral
            | Kind::NoSubstitutionTemplateLiteral
            | Kind::TemplateExpression
            | Kind::TrueKeyword
            | Kind::FalseKeyword
            | Kind::ArrayLiteralExpression
            | Kind::ObjectLiteralExpression
            | Kind::ArrowFunction
            | Kind::FunctionExpression
            | Kind::NewExpression
            | Kind::PrefixUnaryExpression
            | Kind::PostfixUnaryExpression => true,
            Kind::ConditionalExpression => {
                let condition = value.as_conditional_expression();
                is_value(state, condition.when_true, callback) && is_value(state, condition.when_false, callback)
            }
            Kind::BinaryExpression => {
                let binary = value.as_binary_expression();
                match binary.operator_token.kind() {
                    Kind::QuestionQuestionToken | Kind::BarBarToken | Kind::CommaToken => {
                        is_value(state, binary.right(), callback)
                    }
                    Kind::AmpersandAmpersandToken => {
                        is_value(state, binary.left(), callback) && is_value(state, binary.right(), callback)
                    }
                    // what it calculates or compares, but not what it assigns
                    operator => !tsrs_ast::is_assignment_operator(operator),
                }
            }
            Kind::Identifier => {
                let symbol = state.checker.get_symbol_at_location_exported(value);
                let Some(declaration) = symbol.and_then(|symbol| symbol.value_declaration()) else { return false };
                match declaration.kind() {
                    Kind::VariableDeclaration
                        if declaration.parent().is_some_and(|list| list.flags().intersects(NodeFlags::Const)) =>
                    {
                        declaration.name().is_some_and(|name| name.kind() == Kind::Identifier)
                            && declaration.initializer().is_some_and(|initializer| {
                                !is_ancestor_of(initializer, value) && is_value(state, initializer, callback)
                            })
                    }
                    // the item, which the loop found in the list
                    Kind::Parameter => {
                        callback.parameters().first() == Some(&declaration)
                            && declaration.name().is_some_and(|name| name.kind() == Kind::Identifier)
                            && declaration.as_parameter_declaration().dot_dot_dot_token().is_none()
                            && symbol.is_some_and(|symbol| {
                                let places = references_in(state, symbol, callback);
                                !places.into_iter().any(|place| tsrs_ast::is_assignment_target(skip_upwards(place)))
                            })
                    }
                    _ => false,
                }
            }
            _ => false,
        }
    }
    let node = skip_downwards(node);
    let callback = (node.kind() == Kind::CallExpression).then(|| node.arguments().first().copied()).flatten();
    let Some(callback) = callback.map(skip_downwards) else { return true };
    let Some(body) = callback.body() else { return true };
    if body.kind() != Kind::Block {
        return !is_value(state, body, callback);
    }
    // (another `return` than the last keeps the list)
    let last = body.statements().last().filter(|last| last.kind() == Kind::ReturnStatement);
    last.and_then(|last| last.expression()).is_none_or(|value| !is_value(state, value, callback))
}

fn map_constructor(state: &mut TransformState<'_>, prereqs: &mut Prereqs, node: P<Node>) -> Expr {
    let Some(&arg) = node.arguments().first() else {
        return create::map([]);
    };
    let mut list = Prereqs::new();
    let transformed = transform_expression(state, &mut list, arg);
    let map_id = temp_id("map");
    let is_filled = fill_from_map(&mut list.statements, &transformed, |value| match value {
        Expr::Array(pair) if pair.len() == 2 => {
            let [mut key, value] = <[Expr; 2]>::try_from(pair).expect("a pair");
            let mut body = Prereqs::new();
            // Luau reads a local key after the value, which may change it. In `{ key, value }` it read the key first
            if is_late_read(&key) && !effects_commute(&get_effects(&key), &get_effects(&value)) {
                key = body.push_to_var(key, "key");
            }
            let target = create::computed_index(map_id.clone().into(), key);
            body.push(create::assignment(target, AssignmentOperator::Assign, value));
            Ok(body.statements)
        }
        value => Err(value),
    });
    if is_filled {
        prereqs.push(create::local(map_id.clone(), Some(create::map([]))));
        prereqs.push_list(list.statements);
        return map_id.into();
    }
    prereqs.push_list(list.statements);
    match transformed {
        // a pair from a multiple-return call has one expression even though it produces two values
        Expr::Array(members) if members.iter().all(|m| matches!(m, Expr::Array(pair) if pair.len() == 2)) => {
            let mut ptr = create_map_pointer("map");
            for pair in members {
                let Expr::Array(pair) = pair else { unreachable!() };
                let [key, value] = <[Expr; 2]>::try_from(pair).expect("a pair");
                assign_to_map_pointer(prereqs, &mut ptr, key, value);
            }
            ptr.value
        }
        transformed => {
            let id = prereqs.push_to_var(create::map([]), "map");
            let value_id = temp_id("v");
            let ids = vec![temp_id("").into(), value_id.clone().into()];
            let value: Expr = value_id.into();
            prereqs.push(create::for_in(
                ids,
                transformed,
                vec![create::assignment(
                    create::computed_index(id.clone(), create::computed_index(value.clone(), create::number(1.0))),
                    AssignmentOperator::Assign,
                    create::computed_index(value, create::number(2.0)),
                )],
            ));
            id
        }
    }
}

fn weak_set_constructor(state: &mut TransformState<'_>, prereqs: &mut Prereqs, node: P<Node>) -> Expr {
    wrap_weak(state, prereqs, node, set_constructor)
}

fn weak_map_constructor(state: &mut TransformState<'_>, prereqs: &mut Prereqs, node: P<Node>) -> Expr {
    wrap_weak(state, prereqs, node, map_constructor)
}

/// `CONSTRUCTOR_MACROS`, by constructor interface.
pub const CONSTRUCTOR_MACROS: &[(&str, ConstructorMacro)] = &[
    ("ArrayConstructor", array_constructor),
    ("SetConstructor", set_constructor),
    ("MapConstructor", map_constructor),
    ("WeakSetConstructor", weak_set_constructor),
    ("WeakMapConstructor", weak_map_constructor),
    ("ReadonlyMapConstructor", map_constructor),
    ("ReadonlySetConstructor", set_constructor),
];
