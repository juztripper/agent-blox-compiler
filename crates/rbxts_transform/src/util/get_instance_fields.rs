//! rbxts-rs: the fields that a new instance of a class gets from its constructors.

use tsrs_ast::{Kind, ModifierFlags, Node};
use tsrs_core::P;

use crate::classes::transform_state::TransformState;
use crate::util::find_constructor::find_constructor;
use crate::util::symbols::{get_extends_node, get_original_symbol_of_node};
use crate::util::traversal::{has_syntactic_modifier, skip_downwards};

/// The names of the fields that the constructor of `class` sets, those of its base classes first: parameter properties,
/// properties with an initializer, and assignments to `this.name` in the constructor itself. Of a class without code
/// (`declare`, a package's), the properties that it says every instance has.
pub fn get_instance_fields(state: &mut TransformState<'_>, class: P<Node>) -> Vec<&'static str> {
    let mut classes = Vec::new();
    let mut current = Some(class);
    while let Some(class) = current
        && !classes.contains(&class)
    {
        classes.push(class);
        current = get_base_class(state, class);
    }

    let mut fields = Vec::new();
    for &class in classes.iter().rev() {
        add_own_fields(class, &mut fields);
    }
    fields
}

fn get_base_class(state: &mut TransformState<'_>, class: P<Node>) -> Option<P<Node>> {
    let base = skip_downwards(get_extends_node(class)?.expression()?);
    let symbol = get_original_symbol_of_node(state.checker, base)?;
    symbol.value_declaration().filter(|&declaration| tsrs_ast::is_class_like(declaration))
}

fn add_field(fields: &mut Vec<&'static str>, name: P<Node>) {
    if matches!(name.kind(), Kind::Identifier | Kind::StringLiteral) && !fields.contains(&name.text()) {
        fields.push(name.text());
    }
}

fn add_own_fields(class: P<Node>, fields: &mut Vec<&'static str>) {
    let constructor = find_constructor(class);
    if let Some(constructor) = constructor {
        for &parameter in constructor.parameters() {
            if tsrs_ast::is_parameter_property_declaration(parameter, constructor)
                && let Some(name) = parameter.name()
            {
                add_field(fields, name);
            }
        }
    }
    let is_ambient = tsrs_ast::get_source_file_of_node(class).is_some_and(|file| file.get().is_declaration_file.get())
        || has_syntactic_modifier(class, ModifierFlags::Ambient);
    for &member in class.members() {
        if member.kind() == Kind::PropertyDeclaration
            && !tsrs_ast::has_static_modifier(member)
            && (member.initializer().is_some() || is_ambient && member.question_token().is_none())
            && let Some(name) = member.name()
        {
            add_field(fields, name);
        }
    }
    if let Some(body) = constructor.and_then(|constructor| constructor.body()) {
        add_assigned_fields(body, fields);
    }
}

/// `this.name = value`, not in a function.
fn add_assigned_fields(node: P<Node>, fields: &mut Vec<&'static str>) {
    if tsrs_ast::is_function_like(node) || tsrs_ast::is_class_like(node) {
        return;
    }
    if node.kind() == Kind::BinaryExpression
        && node.as_binary_expression().operator_token.kind() == Kind::EqualsToken
        && node.as_binary_expression().left.kind() == Kind::PropertyAccessExpression
    {
        let target = node.as_binary_expression().left;
        if target.expression().is_some_and(|receiver| receiver.kind() == Kind::ThisKeyword)
            && let Some(name) = target.name()
        {
            add_field(fields, name);
        }
    }
    node.for_each_child(&mut |child| {
        add_assigned_fields(child, fields);
        false
    });
}
