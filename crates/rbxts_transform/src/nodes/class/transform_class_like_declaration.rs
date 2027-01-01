//! `nodes/class/transformClassLikeDeclaration.ts`: class declarations and expressions.
//!
//! ```lua
//! local Class
//! do
//!     -- boilerplate: the class table, its metatable, `Class.new`
//!     -- the constructor, then the methods
//!     -- static properties and static blocks
//!     -- decorators
//! end
//! ```
//!
//! rbxts-rs: the block is only there when something in it needs a local, such as `local super = Base`.

use rbxts_luau::{
    AnyIdentifier, AssignmentOperator, BinaryOperator, ElseBody, Expr, MethodDeclaration, Stmt, create, globals,
};
use tsrs_ast::{Kind, ModifierFlags, Node, SymbolFlags};
use tsrs_core::P;

use crate::classes::prereqs::{Prereqs, as_any_identifier, temp_id};
use crate::classes::transform_state::TransformState;
use crate::nodes::class::transform_class_constructor::{
    transform_class_constructor, transform_implicit_class_constructor,
};
use crate::nodes::class::transform_decorators::transform_decorators;
use crate::nodes::class::transform_property_declaration::transform_property_declaration;
use crate::nodes::expressions::transform_expression::{kind_name, transform_expression};
use crate::nodes::expressions::transform_identifier::transform_identifier_defined;
use crate::nodes::statements::transform_block::transform_block;
use crate::nodes::transform_method_declaration::transform_method_declaration;
use crate::plugins::live::LiveFrame;
use crate::shared::diagnostics::errors;
use crate::util::find_constructor::find_constructor;
use crate::util::get_instance_fields::get_instance_fields;
use crate::util::pointer::Pointer;
use crate::util::private_functions::find_private_functions;
use crate::util::symbols::get_extends_node;
use crate::util::traversal::has_syntactic_modifier;
use crate::util::types::get_error_type;
use crate::util::validate_method_assignment::validate_method_assignment;

const MAGIC_TO_STRING_METHOD: &str = "toString";

/// The result of [`transform_class_like_declaration`]: the statements, and the name the class ends up in.
pub struct TransformedClass {
    /// `local Class` (unless hoisted) and the `do … end` block that builds the class, or `local Class = …` and what
    /// follows.
    pub statements: Vec<Stmt>,
    /// What the class is stored in: its name, `default`, or a temporary for class expressions.
    pub name: AnyIdentifier,
}

/// `function() return "name" end`
fn create_name_function(name: &str) -> Expr {
    create::function(Vec::new(), false, vec![create::return_stmt(create::string(name))])
}

/// `createBoilerplate`: the class table and its metatable. (`Class.new` is `create_new_function`.)
fn create_boilerplate(
    state: &mut TransformState<'_>,
    node: P<Node>,
    class_name: &AnyIdentifier,
    is_class_expression: bool,
) -> Vec<Stmt> {
    let is_abstract = tsrs_ast::has_abstract_modifier(node);
    let class: Expr = class_name.clone().into();
    let mut statements = Vec::new();

    // if a class is abstract and it does not extend any class, it can just be a plain table
    // otherwise we can use the default boilerplate
    let extends_node = get_extends_node(node);
    if is_abstract && extends_node.is_none() {
        statements.push(create::assignment(class.clone(), AssignmentOperator::Assign, create::map([])));
    } else {
        // rbxts-rs: the class's own name, also when its variable has another (`renamed_identifier`)
        let name = match (node.name(), class_name) {
            (Some(name), _) => name.text(),
            (None, AnyIdentifier::Temporary(_)) => "Anonymous",
            (None, AnyIdentifier::Identifier(identifier)) => identifier.name.as_str(),
        };
        let mut metatable_fields = vec![(globals::strings::__tostring(), create_name_function(name))];

        if let Some(extends_node) = extends_node {
            let mut extends_exp_prereqs = Prereqs::new();
            let extends_expression = extends_node.expression().expect("an extends clause has an expression");
            let extends_exp = transform_expression(state, &mut extends_exp_prereqs, extends_expression);
            let super_id = create::any_id("super");
            statements.extend(extends_exp_prereqs.statements);
            statements.push(create::local(super_id.clone(), Some(extends_exp)));
            metatable_fields.push((globals::strings::__index(), super_id.into()));
        }

        let metatable = create::call(globals::setmetatable(), vec![create::map([]), create::map(metatable_fields)]);

        if is_class_expression && let Some(name) = node.name() {
            let left = as_any_identifier(transform_identifier_defined(state, name));
            statements.push(create::local(left, Some(metatable)));
        } else {
            statements.push(create::assignment(class.clone(), AssignmentOperator::Assign, metatable));
        }

        // className.__index = className;
        statements.push(create::assignment(
            create::property(class.clone(), "__index"),
            AssignmentOperator::Assign,
            class.clone(),
        ));
    }

    statements
}

/// The constructor can return a value of its own, which `new` gives instead of the instance.
fn returns_value(statements: &[Stmt]) -> bool {
    statements.iter().any(|statement| match statement {
        Stmt::Return(node) => !matches!(node.expressions.as_slice(), [] | [Expr::Nil]),
        Stmt::If(node) => {
            returns_value(&node.statements)
                || match &node.else_body {
                    ElseBody::If(next) => returns_value(std::slice::from_ref(&Stmt::If(next.clone()))),
                    ElseBody::Block(statements) => returns_value(statements),
                }
        }
        statement if statement.is_function_like() => false,
        statement => statement.statements().is_some_and(|statements| returns_value(statements)),
    })
}

/// With this many fields or more, an instance starts as a table that has room for them.
const MIN_FIELDS_TO_LIST: usize = 3;

/// `Class.new`, for the lowered `constructor`:
///
/// ```lua
/// function Class.new(x, y, ...)
///     local self = setmetatable({ x = nil, y = nil, z = nil }, Class)
///     self:constructor(x, y, ...)
///     return self
/// end
/// ```
///
/// rbxts-rs: roblox-ts writes `function Class.new(...)`, an empty table, and `return self:constructor(...) or self`
/// also for a constructor that returns nothing. A table that has to grow for each field costs about as much as all the
/// rest of making an instance.
fn create_new_function(class_name: &AnyIdentifier, constructor: &MethodDeclaration, fields: &[&'static str]) -> Stmt {
    let class: Expr = class_name.clone().into();
    let parameters: Vec<AnyIdentifier> = constructor
        .parameters
        .iter()
        .map(|parameter| match (parameter, class_name) {
            // a parameter that would hide the class
            (AnyIdentifier::Identifier(id), AnyIdentifier::Identifier(class)) if id.name == class.name => {
                temp_id(id.name.as_str()).into()
            }
            _ => parameter.clone(),
        })
        .collect();
    let mut arguments: Vec<Expr> = parameters.iter().cloned().map(Expr::from).collect();
    if constructor.has_dot_dot_dot {
        arguments.push(create::var_args());
    }

    let fields = if fields.len() < MIN_FIELDS_TO_LIST { &[] } else { fields };
    let instance = create::map(fields.iter().map(|&field| (create::string(field), Expr::Nil)).collect::<Vec<_>>());
    let mut statements = vec![create::local(
        as_any_identifier(globals::self_()),
        Some(create::call(globals::setmetatable(), vec![instance, class.clone()])),
    )];
    let construct = create::method_call(globals::self_(), "constructor", arguments);
    if returns_value(&constructor.statements) {
        statements.push(create::return_stmt(create::binary(construct, BinaryOperator::Or, globals::self_())));
    } else {
        statements.push(create::call_statement(construct));
        statements.push(create::return_stmt(globals::self_()));
    }
    create::function_declaration(
        false,
        create::property(class, "new"),
        parameters,
        constructor.has_dot_dot_dot,
        statements,
    )
}

/// `local Class = …` instead of `local Class` and a block that assigns it, when nothing else in the block is a local.
/// (`functions`: its private methods that are local functions, whose names nothing after the class uses.)
fn without_block(class_name: &AnyIdentifier, functions: &[Expr], statements: &mut [Stmt]) -> bool {
    let declares_locals = |statement: &Stmt| match statement {
        Stmt::VariableDeclaration(_) => true,
        Stmt::FunctionDeclaration(node) => node.localize && !functions.contains(&node.name),
        _ => false,
    };
    if statements.iter().any(declares_locals) {
        return false;
    }
    let class: Expr = class_name.clone().into();
    let Some(Stmt::Assignment(first)) = statements.first_mut() else { return false };
    if first.left != [class] {
        return false;
    }
    let value = first.right.pop();
    statements[0] = create::local(class_name.clone(), value);
    true
}

/// `isClassHoisted`: the class is used before its declaration, so `local Class` was already emitted above it.
fn is_class_hoisted(state: &mut TransformState<'_>, node: P<Node>) -> bool {
    match node.name() {
        Some(name) => {
            let symbol = state.checker.get_symbol_at_location_exported(name).expect("a class name has a symbol");
            state.is_hoisted.get(&symbol) == Some(&true)
        }
        None => false,
    }
}

/// The text of an identifier or string literal member name (`ts.isIdentifier(name) || ts.isStringLiteral(name)`).
fn identifier_or_string_name(member: P<Node>) -> Option<(P<Node>, &'static str)> {
    let name = member.name()?;
    matches!(name.kind(), Kind::Identifier | Kind::StringLiteral).then(|| (name, name.text()))
}

/// Static properties and static blocks, in source order.
///
/// rbxts-rs: this is where the plugin `class` hook (docs/design.md, "Plugins") adds its statements, right after these
/// and before the decorators are applied; keep the static emission in this one function.
fn transform_static_declarations(
    state: &mut TransformState<'_>,
    node: P<Node>,
    static_declarations: &[P<Node>],
    internal_name: &AnyIdentifier,
) -> Vec<Stmt> {
    let mut statements = Vec::new();
    for &declaration in static_declarations {
        let is_block = declaration.kind() == Kind::ClassStaticBlockDeclaration;
        if is_block || declaration.initializer().is_some() {
            statements.extend(state.get_member_comments(declaration));
        }
        if declaration.kind() == Kind::ClassStaticBlockDeclaration {
            let body = declaration.as_class_static_block_declaration().body;
            // rbxts-rs: the block is a statement a TS transformer sees (TypeScript's `isStatement`), lowered here rather
            // than through `transformStatement`: offered to the plugins' statement hooks first (docs/design.md,
            // "Plugins")
            let live = crate::plugins::live::push(state, || LiveFrame::block(&statements));
            match crate::plugins::dispatch::claim_statement(state, body) {
                Some(claimed) => statements.extend(claimed),
                None => statements.extend(transform_block(state, body)),
            }
            crate::plugins::live::pop(state, live);
        } else {
            let mut property_prereqs = Prereqs::new();
            let property = transform_property_declaration(state, &mut property_prereqs, declaration, internal_name);
            statements.extend(property_prereqs.statements);
            statements.extend(property);
        }
    }
    statements.extend(crate::plugins::dispatch::class_statements(state, node, internal_name));
    statements
}

/// `transformClassLikeDeclaration`
pub fn transform_class_like_declaration(state: &mut TransformState<'_>, node: P<Node>) -> TransformedClass {
    let is_class_expression = node.kind() == Kind::ClassExpression;
    let mut statements = Vec::new();

    let is_export_default = has_syntactic_modifier(node, ModifierFlags::ExportDefault);

    /*
        local className;
        do
            OOP boilerplate
            class functions
        end
    */

    let should_use_internal_name = is_class_expression && node.name().is_some();

    let return_var: AnyIdentifier = if should_use_internal_name {
        temp_id("class").into()
    } else if let Some(name) = node.name() {
        as_any_identifier(transform_identifier_defined(state, name))
    } else if is_export_default {
        create::any_id("default")
    } else {
        temp_id("class").into()
    };

    let internal_name = match node.name() {
        Some(name) if should_use_internal_name => as_any_identifier(transform_identifier_defined(state, name)),
        _ => return_var.clone(),
    };
    state.class_identifier_map.insert(node, internal_name.clone());
    let is_hoisted = is_class_hoisted(state, node);
    if !is_hoisted {
        statements.push(create::local(return_var.clone(), None));
    }

    // OOP boilerplate + class functions
    let mut statements_inner = create_boilerplate(state, node, &internal_name, is_class_expression);

    let private_functions = find_private_functions(state, node);
    let mut function_names = Vec::new();
    for &method in &private_functions {
        let mut ptr = Pointer { name: "name".to_owned(), value: internal_name.clone().into() };
        let function = transform_method_declaration(state, &mut Prereqs::new(), method, &mut ptr);
        statements_inner.extend(state.get_member_comments(method));
        statements_inner.extend(function);
        function_names.push(state.private_functions[&method].clone().into());
    }

    let constructor = match find_constructor(node) {
        Some(constructor) => {
            statements_inner.extend(state.get_member_comments(constructor));
            transform_class_constructor(state, constructor, &internal_name)
        }
        None => transform_implicit_class_constructor(state, node, &internal_name),
    };
    if !tsrs_ast::has_abstract_modifier(node) {
        let fields = get_instance_fields(state, node);
        statements_inner.push(create_new_function(&internal_name, &constructor, &fields));
    }
    statements_inner.push(Stmt::MethodDeclaration(Box::new(constructor)));

    for &member in node.members() {
        if matches!(member.kind(), Kind::PropertyDeclaration | Kind::MethodDeclaration)
            && let Some((name, text)) = identifier_or_string_name(member)
            && rbxts_luau::is_reserved_class_field(text)
        {
            state.add_diagnostic(errors::no_reserved_class_fields(name));
        }
        if tsrs_ast::is_auto_accessor_property_declaration(member) {
            // member must have AccessorKeyword to be AutoAccessorPropertyDeclaration
            let keyword = member
                .modifiers()
                .and_then(|m| m.nodes().iter().copied().find(|m| m.kind() == Kind::AccessorKeyword))
                .expect("an auto-accessor has the accessor keyword");
            state.add_diagnostic(errors::no_auto_accessor_modifiers(keyword));
        }
    }

    let mut methods = Vec::new();
    let mut static_declarations = Vec::new();

    for &member in node.members() {
        validate_method_assignment(state, member);
        match member.kind() {
            Kind::Constructor | Kind::IndexSignature | Kind::SemicolonClassElement => {}
            Kind::MethodDeclaration => methods.push(member),
            // non-static properties are done in transformClassConstructor
            Kind::PropertyDeclaration => {
                if tsrs_ast::has_static_modifier(member) {
                    static_declarations.push(member);
                }
            }
            Kind::GetAccessor | Kind::SetAccessor => state.add_diagnostic(errors::no_getter_setter(member)),
            Kind::ClassStaticBlockDeclaration => static_declarations.push(member),
            // rbxts-rs: roblox-ts asserts here (a crash); an internal error diagnostic keeps the build going
            kind => state.internal_error(member, &format!("ClassMember kind not implemented: {}", kind_name(kind))),
        }
    }

    let class_symbol = node.symbol().expect("a class has a symbol");
    let class_type = state
        .checker
        .get_type_of_symbol_at_location(class_symbol, Some(node))
        .unwrap_or_else(|| get_error_type(state.checker));
    let instance_type = state.checker.get_declared_type_of_symbol_exported(class_symbol);

    let mut ptr = Pointer { name: "name".to_owned(), value: internal_name.clone().into() };
    for method in methods {
        if let Some((name, text)) = identifier_or_string_name(method) {
            if rbxts_luau::is_metamethod(text) {
                state.add_diagnostic(errors::no_class_metamethods(name));
            }

            if tsrs_ast::has_static_modifier(method) {
                if state.checker.get_property_of_type_exported(instance_type, text).is_some() {
                    state.add_diagnostic(errors::no_instance_method_collisions(method));
                }
            } else if state.checker.get_property_of_type_exported(class_type, text).is_some() {
                state.add_diagnostic(errors::no_static_method_collisions(method));
            }
        }

        if private_functions.contains(&method) {
            continue;
        }

        let mut method_prereqs = Prereqs::new();
        let method_statements = transform_method_declaration(state, &mut method_prereqs, method, &mut ptr);
        statements_inner.extend(method_prereqs.statements);
        if !method_statements.is_empty() {
            statements_inner.extend(state.get_member_comments(method));
        }
        statements_inner.extend(method_statements);
    }

    let to_string_property = state.checker.get_property_of_type_exported(instance_type, MAGIC_TO_STRING_METHOD);
    if to_string_property.is_some_and(|p| p.flags().intersects(SymbolFlags::Method)) {
        statements_inner.push(create::method_declaration(
            internal_name.clone().into(),
            "__tostring",
            Vec::new(),
            false,
            vec![create::return_stmt(create::method_call(globals::self_(), MAGIC_TO_STRING_METHOD, Vec::new()))],
        ));
    }

    // rbxts-rs: static blocks are `do` blocks in the class's block, after `local Class` and what precedes them, for
    // plugins (`live_before_statement`)
    let live = crate::plugins::live::push(state, || LiveFrame::block(&statements));
    let inner = crate::plugins::live::push(state, || LiveFrame::block(&statements_inner));
    let static_statements = transform_static_declarations(state, node, &static_declarations, &internal_name);
    crate::plugins::live::pop(state, inner);
    crate::plugins::live::pop(state, live);
    statements_inner.extend(static_statements);

    // if using internal name, assign to return var
    if should_use_internal_name {
        statements_inner.push(create::assignment(
            return_var.clone().into(),
            AssignmentOperator::Assign,
            internal_name.into(),
        ));
    }

    statements_inner.extend(transform_decorators(state, node, &return_var));

    if !is_hoisted && without_block(&return_var, &function_names, &mut statements_inner) {
        statements = statements_inner;
    } else {
        statements.push(create::do_stmt(statements_inner));
    }

    TransformedClass { statements, name: return_var }
}
