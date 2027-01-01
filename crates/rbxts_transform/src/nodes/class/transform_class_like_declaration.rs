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

use rbxts_luau::evaluation::node::{LuauNode, for_each_child};
use rbxts_luau::{
    AnyIdentifier, AssignmentOperator, BinaryOperator, ElseBody, Expr, Facts, FunctionExpression, MapField,
    MethodDeclaration, Stmt, create, globals,
};
use tsrs_ast::{Kind, ModifierFlags, Node, Symbol, SymbolFlags};
use tsrs_core::P;

use crate::classes::prereqs::{Prereqs, as_any_identifier, temp_id};
use crate::classes::transform_state::TransformState;
use crate::macros::callbacks::counts_functions;
use crate::nodes::class::transform_class_constructor::{
    transform_class_constructor, transform_implicit_class_constructor,
};
use crate::nodes::class::transform_decorators::transform_decorators;
use crate::nodes::class::transform_property_declaration::transform_property_declaration;
use crate::nodes::expressions::transform_expression::{kind_name, transform_expression};
use crate::nodes::expressions::transform_identifier::transform_identifier_defined;
use crate::nodes::statements::transform_block::transform_block;
use crate::nodes::transform_method_declaration::transform_method_declaration;
use crate::plugins::dispatch::is_decorated;
use crate::plugins::live::LiveFrame;
use crate::shared::diagnostics::errors;
use crate::util::find_constructor::find_constructor;
use crate::util::get_instance_fields::get_instance_fields;
use crate::util::pointer::Pointer;
use crate::util::private_functions::{find_private_functions, is_constructor_unseen, is_property_name};
use crate::util::symbols::{get_extends_node, is_symbol_mutable};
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

/// rbxts-rs: whether `base`, which is `written` in the output, is the same variable with the same value everywhere in
/// `class`. Then `super.move()` is `Animal.move(self)`, and the class needs no `local super = Animal` and no block for it.
fn is_constant_in_class(state: &mut TransformState<'_>, class: P<Node>, base: P<Node>, written: &Expr) -> bool {
    fn is_hidden(state: &mut TransformState<'_>, symbol: P<Symbol>, name: P<Node>, node: P<Node>) -> bool {
        let is_same_text = node.kind() == Kind::Identifier && node.text() == name.text();
        is_same_text && !is_property_name(node) && state.checker.get_symbol_at_location_exported(node) != Some(symbol)
            || node.for_each_child(&mut |child| is_hidden(state, symbol, name, child))
    }
    if base.kind() != Kind::Identifier || !matches!(written, Expr::Identifier(_) | Expr::TemporaryIdentifier(_)) {
        return false;
    }
    let Some(symbol) = state.checker.get_symbol_at_location_exported(base) else { return false };
    symbol.flags().intersects(SymbolFlags::Class | SymbolFlags::BlockScopedVariable | SymbolFlags::Alias)
        && !is_symbol_mutable(state, symbol)
        && !is_hidden(state, symbol, base, class)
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
            statements.extend(extends_exp_prereqs.statements);
            if is_constant_in_class(state, node, extends_expression, &extends_exp) {
                state.base_classes.insert(node, extends_exp.clone());
                metatable_fields.push((globals::strings::__index(), extends_exp));
            } else {
                let super_id = create::any_id("super");
                statements.push(create::local(super_id.clone(), Some(extends_exp)));
                metatable_fields.push((globals::strings::__index(), super_id.into()));
            }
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

/// The parameter of the constructor has the name of the class.
fn hides_class(parameter: &AnyIdentifier, class_name: &AnyIdentifier) -> bool {
    match (parameter, class_name) {
        (AnyIdentifier::Identifier(id), AnyIdentifier::Identifier(class)) => id.name == class.name,
        _ => false,
    }
}

/// What a constructor does that only sets fields.
struct FieldValues {
    /// `if speed == nil then speed = 5 end`, and the comments that belong to no field.
    defaults: Vec<Stmt>,
    fields: Vec<MapField>,
}

/// The values of the fields, if `constructor` sets each one once and does nothing else, so that they can be in the table
/// that `new` makes. They are evaluated there in the same order, and nothing else has the instance before all of them are.
///
/// None of them may use `self`, which isn't there yet, and functions are not written twice.
fn get_field_values(class_name: &AnyIdentifier, constructor: &MethodDeclaration) -> Option<FieldValues> {
    fn is_for_table(node: LuauNode<'_>) -> bool {
        let is_for_table_itself = match node {
            LuauNode::Expr(Expr::Function(_)) => false,
            LuauNode::Expr(Expr::Identifier(id)) => id.name != "self",
            LuauNode::Expr(Expr::Call(call)) => !counts_functions(call),
            _ => true,
        };
        let mut is_all = is_for_table_itself;
        for_each_child(node, &mut |child| is_all = is_all && is_for_table(child));
        is_all
    }
    let is_parameter = |target: &Expr| constructor.parameters.iter().any(|p| Expr::from(p.clone()) == *target);
    // a parameter that would hide the class has another name in `new`
    if constructor.parameters.iter().any(|parameter| hides_class(parameter, class_name)) {
        return None;
    }

    let mut values = FieldValues { defaults: Vec::new(), fields: Vec::new() };
    let mut comments = Vec::new();
    for statement in &constructor.statements {
        match statement {
            Stmt::Comment(text) => comments.push(text.clone()),
            Stmt::If(node) if values.fields.is_empty() && is_for_table(LuauNode::Stmt(statement)) => {
                let is_default = match (node.statements.as_slice(), &node.else_body) {
                    ([Stmt::Assignment(set)], ElseBody::Block(rest)) => {
                        rest.is_empty() && set.left.iter().all(is_parameter)
                    }
                    _ => false,
                };
                if !is_default {
                    return None;
                }
                values.defaults.extend(comments.drain(..).map(Stmt::Comment));
                values.defaults.push(statement.clone());
            }
            Stmt::Assignment(node) if node.operator == AssignmentOperator::Assign => {
                let ([target], [value]) = (node.left.as_slice(), node.right.as_slice()) else { return None };
                let (receiver, index) = match target {
                    Expr::PropertyAccess(target) => (&target.expression, create::string(target.name.clone())),
                    Expr::ComputedIndex(target) => (&target.expression, target.index.clone()),
                    _ => return None,
                };
                let is_new = matches!(index, Expr::String(_)) && values.fields.iter().all(|field| field.index != index);
                if *receiver != globals::self_() || !is_new || !is_for_table(LuauNode::Expr(value)) {
                    return None;
                }
                let comments = std::mem::take(&mut comments);
                values.fields.push(MapField { comments, index, value: value.clone() });
            }
            _ => return None,
        }
    }
    // comments below the last field
    values.defaults.extend(comments.into_iter().map(Stmt::Comment));
    Some(values)
}

/// `function Class.new(…)` that does the work of `constructor`, and is native if that is.
fn create_new_instead_of(
    constructor: &MethodDeclaration,
    parameters: Vec<AnyIdentifier>,
    class: Expr,
    statements: Vec<Stmt>,
) -> Stmt {
    let (native, has_dot_dot_dot) = (constructor.native, constructor.has_dot_dot_dot);
    let function = FunctionExpression { native, parameters, has_dot_dot_dot, statements, facts: Facts::default() };
    create::named_function(false, create::property(class, "new"), function)
}

/// `Class.new` with the values of the fields, instead of a call of the constructor:
///
/// ```lua
/// function Class.new(x, y)
///     return setmetatable({ x = x, y = y, items = {} }, Class)
/// end
/// ```
fn create_new_function_with_values(
    class_name: &AnyIdentifier,
    constructor: &MethodDeclaration,
    values: FieldValues,
) -> Stmt {
    let class: Expr = class_name.clone().into();
    let mut statements = values.defaults;
    let instance = create::call(globals::setmetatable(), vec![Expr::Map(values.fields), class.clone()]);
    statements.push(create::return_stmt(instance));
    create_new_instead_of(constructor, constructor.parameters.clone(), class, statements)
}

/// With this many fields or more, an instance starts as a table that has room for them.
const MIN_FIELDS_TO_LIST: usize = 3;

/// `local self = setmetatable({ x = nil, y = nil, z = nil }, Class)`
fn create_instance(class: &Expr, fields: &[&'static str]) -> Stmt {
    let fields = if fields.len() < MIN_FIELDS_TO_LIST { &[] } else { fields };
    let instance = create::map(fields.iter().map(|&field| (create::string(field), Expr::Nil)).collect::<Vec<_>>());
    create::local(
        as_any_identifier(globals::self_()),
        Some(create::call(globals::setmetatable(), vec![instance, class.clone()])),
    )
}

/// Whether the body of the constructor does the same in `new`: it doesn't `return`, and nothing in it counts functions.
fn can_be_in_new(class_name: &AnyIdentifier, constructor: &MethodDeclaration) -> bool {
    fn fits(node: LuauNode<'_>, is_nested: bool) -> bool {
        let fits_itself = match node {
            LuauNode::Stmt(Stmt::Return(_)) => is_nested,
            LuauNode::Expr(Expr::Call(call)) => !counts_functions(call),
            _ => true,
        };
        let is_function = match node {
            LuauNode::Expr(Expr::Function(_)) => true,
            LuauNode::Stmt(statement) => statement.is_function_like(),
            _ => false,
        };
        let mut all_fit = fits_itself;
        for_each_child(node, &mut |child| all_fit = all_fit && fits(child, is_nested || is_function));
        all_fit
    }
    !constructor.parameters.iter().any(|parameter| hides_class(parameter, class_name))
        && constructor.statements.iter().all(|statement| fits(LuauNode::Stmt(statement), false))
}

/// `Class.new` with the body of a constructor that nothing else calls:
///
/// ```lua
/// function Class.new(x)
///     local self = setmetatable({}, Class)
///     self.x = x
///     self:start()
///     return self
/// end
/// ```
fn create_new_function_with_body(
    class_name: &AnyIdentifier,
    mut constructor: MethodDeclaration,
    fields: &[&'static str],
) -> Stmt {
    let class: Expr = class_name.clone().into();
    let mut statements = vec![create_instance(&class, fields)];
    statements.append(&mut constructor.statements);
    statements.push(create::return_stmt(globals::self_()));
    let parameters = std::mem::take(&mut constructor.parameters);
    create_new_instead_of(&constructor, parameters, class, statements)
}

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
        .map(|parameter| match parameter {
            AnyIdentifier::Identifier(id) if hides_class(parameter, class_name) => temp_id(id.name.as_str()).into(),
            _ => parameter.clone(),
        })
        // (it only passes them on)
        .map(|mut parameter| {
            parameter.facts_mut().set_parameter_type(None);
            parameter
        })
        .collect();
    let mut arguments: Vec<Expr> = parameters.iter().cloned().map(Expr::from).collect();
    if constructor.has_dot_dot_dot {
        arguments.push(create::var_args());
    }

    let mut statements = vec![create_instance(&class, fields)];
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

/// A class without a base class and decorators, whose instances are plain tables.
fn is_plain_class(node: P<Node>) -> bool {
    // `static __newindex = …` would see the constructor set the fields
    let is_metamethod = |name: P<Node>| name.kind() != Kind::Identifier || name.text().starts_with("__");
    !tsrs_ast::has_abstract_modifier(node)
        && get_extends_node(node).is_none()
        && !is_decorated(node)
        && !node.members().iter().any(|m| tsrs_ast::has_static_modifier(*m) && m.name().is_some_and(is_metamethod))
}

/// `Class.new` and `Class:constructor`, or only the first where that does it all. `is_unseen`: nothing else can call the
/// constructor.
fn create_new_and_constructor(
    state: &mut TransformState<'_>,
    node: P<Node>,
    class_name: &AnyIdentifier,
    constructor: MethodDeclaration,
    is_unseen: bool,
) -> Vec<Stmt> {
    let values = if is_plain_class(node) { get_field_values(class_name, &constructor) } else { None };
    if let Some(mut values) = values {
        if is_unseen {
            return vec![create_new_function_with_values(class_name, &constructor, values)];
        }
        // the comments stay with the constructor
        values.defaults.retain(|statement| !statement.is_comment());
        values.fields.iter_mut().for_each(|field| field.comments.clear());
        let new = create_new_function_with_values(class_name, &constructor, values);
        return vec![new, Stmt::MethodDeclaration(Box::new(constructor))];
    }
    if tsrs_ast::has_abstract_modifier(node) {
        return vec![Stmt::MethodDeclaration(Box::new(constructor))];
    }
    let fields = get_instance_fields(state, node);
    if is_unseen && can_be_in_new(class_name, &constructor) {
        return vec![create_new_function_with_body(class_name, constructor, &fields)];
    }
    let new = create_new_function(class_name, &constructor, &fields);
    vec![new, Stmt::MethodDeclaration(Box::new(constructor))]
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
/// and before the decorators are applied; keep the static emission in this one function. Also gives whether one did.
fn transform_static_declarations(
    state: &mut TransformState<'_>,
    node: P<Node>,
    static_declarations: &[P<Node>],
    internal_name: &AnyIdentifier,
) -> (Vec<Stmt>, bool) {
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
    let of_plugins = crate::plugins::dispatch::class_statements(state, node, internal_name);
    let is_used_by_plugins = !of_plugins.is_empty();
    statements.extend(of_plugins);
    (statements, is_used_by_plugins)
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
    let new_index = statements_inner.len();
    let is_unseen = is_plain_class(node) && is_constructor_unseen(state, node);
    let unseen_constructor = (is_unseen && state.plugins.is_some()).then(|| constructor.clone());
    statements_inner.extend(create_new_and_constructor(state, node, &internal_name, constructor, is_unseen));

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
    let (static_statements, is_used_by_plugins) =
        transform_static_declarations(state, node, &static_declarations, &internal_name);
    crate::plugins::live::pop(state, inner);
    crate::plugins::live::pop(state, live);
    if is_used_by_plugins && let Some(constructor) = unseen_constructor {
        // their code can hand the class to anybody
        let both = create_new_and_constructor(state, node, &internal_name, constructor, false);
        statements_inner.splice(new_index..=new_index, both);
    }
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
