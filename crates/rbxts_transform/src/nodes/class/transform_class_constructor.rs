//! `nodes/class/transformClassConstructor.ts`: `function Class:constructor(…)`, with parameter properties and
//! instance property initializers.

use rbxts_luau::{AnyIdentifier, AssignmentOperator, Expr, MethodDeclaration, Stmt, create, globals};
use rustc_hash::FxHashSet;
use tsrs_ast::{Kind, Node, Symbol, SymbolFlags};
use tsrs_core::P;

use crate::classes::prereqs::{Prereqs, temp_id};
use crate::classes::transform_state::TransformState;
use crate::nodes::expressions::transform_expression::transform_expression;
use crate::nodes::expressions::transform_identifier::transform_identifier_defined;
use crate::nodes::transform_parameters::{TransformedParameters, transform_parameters};
use crate::nodes::transform_property_name::transform_property_name;
use crate::nodes::transform_statement_list::{transform_ordered_statements, transform_statement_list};
use crate::plugins::live::LiveFrame;
use crate::shared::diagnostics::errors;
use crate::util::async_functions::assign_field;
use crate::util::forward_rest::forward_rest;
use crate::util::function_order::{declared_names, order_functions};
use crate::util::get_declared_variables::get_declared_variables_from_binding_name;
use crate::util::symbols::{get_extends_node, readable_name};
use crate::util::traversal::is_ancestor_of;

const CONSTRUCTOR: &str = "constructor";

/// `self[name] = initializer` for each instance property with an initializer.
fn transform_property_initializers(state: &mut TransformState<'_>, node: P<Node>) -> Vec<Stmt> {
    let mut statements = Vec::new();
    for &member in node.members() {
        if member.kind() != Kind::PropertyDeclaration || tsrs_ast::has_static_modifier(member) {
            continue;
        }

        let name = member.name().expect("a property has a name");
        if name.kind() == Kind::PrivateIdentifier {
            state.add_diagnostic(errors::no_private_identifier(node));
            continue;
        }

        let Some(initializer) = member.initializer() else { continue };
        statements.extend(state.get_member_comments(member));

        let mut index_prereqs = Prereqs::new();
        let index = transform_property_name(state, &mut index_prereqs, name);
        statements.extend(index_prereqs.statements);

        let mut right_prereqs = Prereqs::new();
        let right = transform_expression(state, &mut right_prereqs, initializer);
        statements.extend(right_prereqs.statements);

        statements.extend(assign_field(globals::self_(), index, right));
    }
    statements
}

/// `transformImplicitClassConstructor`: the constructor of a class that declares none. A subclass passes its
/// arguments on to `super.constructor`.
pub fn transform_implicit_class_constructor(
    state: &mut TransformState<'_>,
    node: P<Node>,
    name: &AnyIdentifier,
) -> MethodDeclaration {
    let mut statements = Vec::new();
    let mut has_dot_dot_dot = false;

    if get_extends_node(node).is_some() {
        has_dot_dot_dot = true;
        let base = state.base_classes.get(&node).cloned().unwrap_or_else(globals::super_);
        statements.push(create::call_statement(create::call(
            create::property(base, CONSTRUCTOR),
            vec![globals::self_(), create::var_args()],
        )));
    }

    statements.extend(transform_property_initializers(state, node));

    MethodDeclaration {
        native: false,
        expression: name.clone().into(),
        name: CONSTRUCTOR.to_owned(),
        parameters: Vec::new(),
        has_dot_dot_dot,
        statements,
    }
}

/// The names of variables from outside of the class that its property initializers (and computed property names) use.
fn names_used_by_properties(state: &mut TransformState<'_>, class: P<Node>) -> FxHashSet<&'static str> {
    fn collect(state: &mut TransformState<'_>, class: P<Node>, node: P<Node>, names: &mut FxHashSet<&'static str>) {
        if tsrs_ast::is_type_node(node) {
            return;
        }
        if node.kind() == Kind::Identifier {
            let is_value = tsrs_ast::is_expression_node(node)
                || node.parent().is_some_and(|p| p.kind() == Kind::ShorthandPropertyAssignment);
            // (the class's own name is around its members)
            let is_from_outside =
                |symbol: P<Symbol>| !symbol.declarations().iter().any(|&d| d != class && is_ancestor_of(class, d));
            if is_value
                && !names.contains(node.text())
                && state
                    .checker
                    .resolve_name_exported(node.text(), node, SymbolFlags::Value, false)
                    .is_some_and(is_from_outside)
            {
                names.insert(node.text());
            }
        }
        node.for_each_child(&mut |child| {
            collect(state, class, child, names);
            false
        });
    }
    let mut names = FxHashSet::default();
    for &member in class.members() {
        if member.kind() == Kind::PropertyDeclaration
            && !tsrs_ast::has_static_modifier(member)
            && member.initializer().is_some()
        {
            collect(state, class, member, &mut names);
        }
    }
    names
}

/// rbxts-rs: fixes property initializers that read a parameter or a local of the constructor instead of a variable
/// around the class with the same name: they are written into the constructor. That parameter or local gets another
/// name. `before`: the statements of the constructor that go before the initializers.
fn rename_constructor_variables(state: &mut TransformState<'_>, constructor: P<Node>, before: &[P<Node>]) {
    let mut declared = Vec::new();
    for &parameter in constructor.parameters() {
        if let Some(name) = parameter.name() {
            get_declared_variables_from_binding_name(name, &mut declared);
        }
    }
    let body = constructor.body().expect("a constructor implementation has a body");
    if before.iter().any(|statement| statement.kind() == Kind::FunctionDeclaration) {
        // a function before `super()` can use, and so declare early, whatever the constructor declares
        declared.extend(body.statements().iter().copied().flat_map(declared_names));
    } else {
        declared.extend(before.iter().copied().flat_map(declared_names));
    }
    if declared.is_empty() {
        return;
    }

    let names = names_used_by_properties(state, constructor.parent().expect("a constructor has a class"));
    for name in declared {
        if names.contains(name.text()) {
            let id = temp_id(readable_name(name.text()));
            // a parameter property is two symbols: the property, found at its name, and the parameter that is used
            let at_name = state.checker.get_symbol_at_location_exported(name);
            let in_body = state.checker.resolve_name_exported(name.text(), body, SymbolFlags::Value, false);
            for symbol in at_name.into_iter().chain(in_body) {
                state.symbol_to_id_map.insert(symbol, id.clone());
            }
        }
    }
}

/// `self.name = name` for each parameter property.
fn assign_parameter_properties(state: &mut TransformState<'_>, node: P<Node>) -> Vec<Stmt> {
    let mut statements = Vec::new();
    for &parameter in node.parameters() {
        if tsrs_ast::is_parameter_property_declaration(parameter, node) {
            let name_node = parameter.name().expect("a parameter has a name");
            let param_id = transform_identifier_defined(state, name_node);
            let property_name = match &param_id {
                Expr::Identifier(identifier) => identifier.name.clone(),
                _ => name_node.text().to_owned(),
            };
            let property = create::property(globals::self_(), property_name);
            statements.push(create::assignment(property, AssignmentOperator::Assign, param_id));
        }
    }
    statements
}

/// `super(…)`
fn is_super_call(node: P<Node>) -> bool {
    node.kind() == Kind::CallExpression && node.expression().is_some_and(|c| c.kind() == Kind::SuperKeyword)
}

/// `node` holds a `super(…)` of its own class.
fn calls_super(node: P<Node>) -> bool {
    let is_class = matches!(node.kind(), Kind::ClassDeclaration | Kind::ClassExpression);
    is_super_call(node) || !is_class && node.for_each_child(&mut calls_super)
}

/// `transformClassConstructor`: parameter properties and property initializers go after the first `super(…)`
/// statement.
///
/// rbxts-rs: fixes roblox-ts, which writes them at the start of a constructor without such a statement, so before the
/// fields of the base class are set: `if (big) super(10); else super(5);`. Here they are a function that each `super(…)`
/// calls after it, also where a branch before that statement calls `super(…)` and returns.
pub fn transform_class_constructor(
    state: &mut TransformState<'_>,
    node: P<Node>,
    name: &AnyIdentifier,
) -> MethodDeclaration {
    let body = node.body().expect("a constructor implementation has a body");
    order_functions(state, body);
    let body_statements = state.statements_in_order(body).to_vec();

    // property parameters must come after the first super() call
    let super_index = body_statements.iter().position(|&statement| {
        statement.kind() == Kind::ExpressionStatement && statement.expression().is_some_and(is_super_call)
    });
    // `findIndex` gives -1 when absent, so the first part is empty
    let split = super_index.map_or(0, |i| i + 1);

    rename_constructor_variables(state, node, &body_statements[..split]);
    let TransformedParameters { parameters, mut statements, has_dot_dot_dot } = transform_parameters(state, node);

    let class = node.parent().expect("a constructor has a class");
    let mut after_super = None;
    let calls_super_in_part = match super_index {
        Some(index) => body_statements[..index].iter().copied().any(calls_super),
        None => calls_super(body),
    };
    if calls_super_in_part && get_extends_node(class).is_some() {
        let mut initialize = assign_parameter_properties(state, node);
        initialize.extend(transform_property_initializers(state, class));
        if !initialize.is_empty() {
            let id = temp_id("initialize");
            statements.push(create::function_declaration(true, id.clone().into(), Vec::new(), false, initialize));
            after_super = Some(id);
        }
    }
    let after_outer_super = std::mem::replace(&mut state.after_super, after_super.clone());

    // rbxts-rs: `function Class:constructor(…)` (with `self`), for plugins (`live_before_statement`)
    let live = crate::plugins::live::push(state, || LiveFrame::function(parameters.len() + 1, &statements));
    let prologue = statements.len();
    // (roblox-ts writes the comments at the end of the constructor here too)
    statements.extend(transform_ordered_statements(state, Some(body), &body_statements[..split], None));

    if after_super.is_none() {
        statements.extend(assign_parameter_properties(state, node));
        statements.extend(transform_property_initializers(state, class));
    }

    // the statements after `super(…)` see those before it and the initializers
    crate::plugins::live::grow(state, live, &statements[prologue..]);
    statements.extend(transform_statement_list(state, Some(body), &body_statements[split..]));
    crate::plugins::live::pop(state, live);
    state.after_super = after_outer_super;
    if has_dot_dot_dot {
        forward_rest(&mut statements);
    }

    MethodDeclaration {
        native: state.native_functions.contains(&node),
        expression: name.clone().into(),
        name: CONSTRUCTOR.to_owned(),
        parameters,
        has_dot_dot_dot,
        statements,
    }
}
