//! `nodes/transformMethodDeclaration.ts`: a method of an object literal or a class, added to the table `ptr` points
//! at.

use rbxts_luau::{Expr, FunctionExpression, Stmt, create};
use tsrs_ast::{Kind, ModifierFlags, Node};
use tsrs_core::P;

use crate::classes::prereqs::{Prereqs, temp_id};
use crate::classes::transform_state::TransformState;
use crate::nodes::transform_parameters::{TransformedParameters, transform_parameters};
use crate::nodes::transform_property_name::transform_property_name;
use crate::nodes::transform_statement_list::transform_statement_list;
use crate::shared::diagnostics::errors;
use crate::util::async_functions::assign_field;
use crate::util::forward_rest::forward_rest;
use crate::util::is_method::is_method;
use crate::util::pointer::{Pointer, assign_to_map_pointer};
use crate::util::traversal::has_syntactic_modifier;
use crate::util::wrap_statements_as_generator::transform_generator_body;

/// `transformMethodDeclaration`: `function ptr:name() … end` (or `function ptr.name()`) when `ptr` is an identifier
/// and the name is a valid identifier, else `ptr[name] = function() … end` (a map field while `ptr` is an inline
/// map).
pub fn transform_method_declaration(
    state: &mut TransformState<'_>,
    prereqs: &mut Prereqs,
    node: P<Node>,
    ptr: &mut Pointer,
) -> Vec<Stmt> {
    let mut result = Vec::new();

    let Some(body) = node.body() else { return Vec::new() };

    let name_node = node.name().expect("a method has a name");
    if name_node.kind() == Kind::PrivateIdentifier {
        state.add_diagnostic(errors::no_private_identifier(name_node));
        return Vec::new();
    }

    let TransformedParameters { mut parameters, mut statements, has_dot_dot_dot } = transform_parameters(state, node);
    let private_function = state.private_functions.get(&node).cloned();
    if private_function.is_some() && is_method(state, node) {
        parameters.remove(0); // remove `self`
    }
    let is_async = has_syntactic_modifier(node, ModifierFlags::Async);
    let is_generator = node.body_data().is_some_and(|b| b.asterisk_token.is_some());
    let live = crate::plugins::live::push_function(state, parameters.len(), &statements);
    let lower = |state: &mut TransformState<'_>| transform_statement_list(state, Some(body), body.statements());
    statements.extend(if is_generator { transform_generator_body(state, node, lower) } else { lower(state) });
    if has_dot_dot_dot {
        forward_rest(&mut statements);
    }
    crate::plugins::live::pop(state, live);

    // rbxts-rs: a private method that doesn't use `this` (`util::private_functions`)
    if let Some(id) = private_function {
        let native = state.native_functions.contains(&node);
        let function =
            FunctionExpression { native, parameters, has_dot_dot_dot, statements, facts: Default::default() };
        return vec![create::named_function(true, id.into(), function)];
    }

    let mut name = transform_property_name(state, prereqs, name_node);

    if tsrs_ast::has_decorators(node) || node.parameters().iter().any(|&parameter| tsrs_ast::has_decorators(parameter))
    {
        if !name.is_simple_primitive() {
            let temp = temp_id("key");
            result.push(create::local(temp.clone(), Some(name)));
            name = Expr::TemporaryIdentifier(temp);
        }
        state.set_class_element_object_key(node, name.clone());
    }

    if is_generator && is_async {
        state.add_diagnostic(errors::no_async_generator_functions(node));
    }

    // (a generator's code is in the function that it makes)
    let native = !is_generator && state.native_functions.contains(&node);
    let mut function =
        FunctionExpression { native, parameters, has_dot_dot_dot, statements, facts: Default::default() };

    // can we use `function class:name() end`?
    if !is_async
        && !matches!(ptr.value, Expr::Map(_))
        && let Expr::String(literal) = &name
        && rbxts_luau::is_valid_identifier(&literal.value)
    {
        if is_method(state, node) {
            function.parameters.remove(0); // remove `self`
            result.push(create::method(ptr.value.clone(), literal.value.clone(), function));
        } else {
            let target = create::property(ptr.value.clone(), literal.value.clone());
            result.push(create::named_function(false, target, function));
        }
        return result;
    }

    let mut expression = Expr::Function(Box::new(function));

    if is_async {
        let callee = state.ts(node, "async");
        expression = create::call(callee, vec![expression]);
        if !matches!(ptr.value, Expr::Map(_)) && matches!(name, Expr::String(_)) {
            result.extend(assign_field(ptr.value.clone(), name, expression));
            return result;
        }
    }

    // we have to use `class[name] = function()`
    let mut assignment_prereqs = Prereqs::new();
    assign_to_map_pointer(&mut assignment_prereqs, ptr, name, expression);
    result.extend(assignment_prereqs.statements);

    result
}
