//! rbxts-rs: private methods that don't use `this`. Such a method is a `local function` before the methods of its class,
//! and `this.cellOf(x)` is `cellOf(x)`: Luau never inlines a method, because it is looked up at each call.
//!
//! It is one only if nothing can tell the difference, so every use of its name in the file has to be a plain call. What
//! another file can still do is to read it by name, `grid["cellOf"]`, which TypeScript allows for private members, or
//! through a type that it gives the object. The names that any file reads that way stay methods ([`names_in_brackets`]).

use std::collections::BTreeSet;

use rbxts_luau::{AnyIdentifier, create};
use rustc_hash::{FxHashMap, FxHashSet};
use tsrs_ast::{Kind, ModifierFlags, Node, SourceFile, Symbol};
use tsrs_checker::{Type, TypeFlags};
use tsrs_core::P;

use crate::classes::prereqs::temp_id;
use crate::classes::transform_state::TransformState;
use crate::util::function_order::declared_names;
use crate::util::symbols::{get_extends_node, is_block_like, is_usable_identifier};
use crate::util::traversal::{get_ancestor, has_syntactic_modifier, is_ancestor_of, skip_downwards};
use crate::util::types::string_literal_value;

/// A function has room for 200 locals. In a block that declares this many, private methods stay methods.
const MOST_LOCALS: usize = 120;

/// The names of members in a file that decide which private methods of other files can be functions.
#[derive(Default)]
pub struct MemberNames {
    private_methods: Vec<String>,
    in_brackets: Vec<String>,
    /// `Inside` in `grid as unknown as Inside`.
    asserted_types: Vec<String>,
    /// The interfaces and type aliases, with the names of their methods.
    types: Vec<(String, Vec<String>)>,
}

/// The name of a member, if it isn't computed.
fn plain_name(member: P<Node>) -> Option<String> {
    let name = member.name()?;
    matches!(name.kind(), Kind::Identifier | Kind::StringLiteral).then(|| name.text().to_owned())
}

/// The names of the methods that a type has where it is written, and of the properties that can hold one.
fn method_names_in(node: P<Node>, names: &mut Vec<String>) {
    let is_method = match node.kind() {
        Kind::MethodSignature => true,
        Kind::PropertySignature => node.type_node().is_none_or(|t| {
            !matches!(
                t.kind(),
                Kind::NumberKeyword
                    | Kind::StringKeyword
                    | Kind::BooleanKeyword
                    | Kind::ArrayType
                    | Kind::TupleType
                    | Kind::TypeLiteral
                    | Kind::LiteralType
            )
        }),
        _ => false,
    };
    if is_method {
        names.extend(plain_name(node));
    }
    node.for_each_child(&mut |child| {
        method_names_in(child, names);
        false
    });
}

impl MemberNames {
    /// Those of `file`, none for a declaration file.
    pub fn of(file: P<SourceFile>) -> MemberNames {
        /// The classes with what they extend.
        type Bases = Vec<(P<Node>, P<Node>)>;
        fn visit(node: P<Node>, names: &mut MemberNames, bases: &mut Bases, variables: &mut FxHashSet<&str>) {
            match node.kind() {
                Kind::MethodDeclaration if has_syntactic_modifier(node, ModifierFlags::Private) => {
                    names.private_methods.extend(plain_name(node));
                }
                Kind::StringLiteral | Kind::NoSubstitutionTemplateLiteral if can_name_member(node) => {
                    names.in_brackets.push(node.text().to_owned());
                }
                Kind::AsExpression | Kind::TypeAssertionExpression => {
                    let t = node.type_node().expect("an assertion has a type");
                    method_names_in(t, &mut names.in_brackets);
                    let value = node.expression().map(tsrs_ast::skip_parentheses);
                    let is_from_any_type = value.is_some_and(|value| {
                        matches!(value.kind(), Kind::AsExpression | Kind::TypeAssertionExpression)
                    });
                    if is_from_any_type && t.kind() == Kind::TypeReference {
                        let name = t.as_type_reference_node().type_name;
                        names.asserted_types.extend((name.kind() == Kind::Identifier).then(|| name.text().to_owned()));
                    }
                }
                Kind::ClassDeclaration | Kind::ClassExpression => {
                    bases.extend(get_extends_node(node).and_then(|base| base.expression()).map(|base| (node, base)));
                }
                Kind::VariableDeclaration | Kind::Parameter => {
                    variables.extend(node.name().filter(|n| n.kind() == Kind::Identifier).map(|n| n.text()));
                }
                Kind::InterfaceDeclaration | Kind::TypeAliasDeclaration => {
                    let mut members = Vec::new();
                    method_names_in(node, &mut members);
                    names.types.extend(plain_name(node).map(|name| (name, members)));
                }
                _ => {}
            }
            node.for_each_child(&mut |child| {
                visit(child, names, bases, variables);
                false
            });
        }
        let mut names = MemberNames::default();
        if !file.get().is_declaration_file() && !tsrs_ast::is_json_source_file(file) {
            let (mut bases, mut variables) = (Bases::new(), FxHashSet::default());
            visit(file.as_node(), &mut names, &mut bases, &mut variables);
            // `class B extends (A as unknown as Base)`: TypeScript doesn't see that it replaces a method of `A`
            for (class, base) in bases {
                if base_variable(base).is_none_or(|name| variables.contains(name)) {
                    names.in_brackets.extend(class.members().iter().filter_map(|&member| plain_name(member)));
                }
            }
        }
        names
    }
}

/// The variable that a class extends, which can hold a class with another type. None for an expression.
fn base_variable(base: P<Node>) -> Option<&'static str> {
    let mut first = base;
    while first.kind() == Kind::PropertyAccessExpression {
        first = first.as_property_access_expression().expression;
    }
    (first.kind() == Kind::Identifier).then(|| first.text())
}

/// The text is a member's name: in `value["name"]`, also in a part of what stands in the brackets, in `"name" in value`
/// and in `const { "name": x } = value`. Or it is the value of a variable or an enum, which can stand in brackets anywhere.
fn can_name_member(text: P<Node>) -> bool {
    let mut node = text;
    while let Some(parent) = node.parent() {
        match parent.kind() {
            Kind::ElementAccessExpression => {
                return parent.as_element_access_expression().argument_expression == node;
            }
            Kind::BinaryExpression if parent.as_binary_expression().operator_token.kind() == Kind::InKeyword => {
                return parent.as_binary_expression().left() == node;
            }
            Kind::ComputedPropertyName | Kind::BindingElement | Kind::PropertyAssignment => {
                return parent.name() == Some(node) || parent.kind() == Kind::ComputedPropertyName || {
                    parent.kind() == Kind::BindingElement && parent.as_binding_element().property_name() == Some(node)
                };
            }
            Kind::VariableDeclaration | Kind::EnumMember => {
                return parent.initializer() == Some(node) && skip_downwards(node) == text;
            }
            _ if tsrs_ast::is_type_node(parent) || tsrs_ast::is_statement(parent) => return false,
            _ => node = parent,
        }
    }
    false
}

/// The private methods that a file of the program can read, by their name in brackets or through a type of its own:
/// `(grid as unknown as { cellOf(x: number): number }).cellOf(1)`.
pub fn names_in_brackets<'a>(files: impl Iterator<Item = &'a MemberNames> + Clone) -> BTreeSet<String> {
    let private: FxHashSet<&str> = files.clone().flat_map(|file| &file.private_methods).map(String::as_str).collect();
    let asserted: FxHashSet<&String> = files.clone().flat_map(|file| &file.asserted_types).collect();
    let types = files.clone().flat_map(|file| &file.types).filter(|(name, _)| asserted.contains(name));
    let in_types = types.flat_map(|(_, members)| members);
    files
        .flat_map(|file| &file.in_brackets)
        .chain(in_types)
        .filter(|name| private.contains(name.as_str()))
        .cloned()
        .collect()
}

/// Where the names of private methods and classes, and what could read them without naming them, stand in a file.
#[derive(Default)]
pub struct FileUses {
    /// By name: the identifiers.
    named: FxHashMap<&'static str, Vec<P<Node>>>,
    /// The values that a type assertion gives another type.
    asserted: Vec<P<Node>>,
    /// `value[key]`, where the key is no literal.
    computed: Vec<P<Node>>,
    /// The names that functions have in the output already.
    taken: FxHashSet<&'static str>,
}

fn collect_uses(file: P<Node>) -> FileUses {
    fn declarations(node: P<Node>, uses: &mut FileUses) {
        let is_private = || has_syntactic_modifier(node, ModifierFlags::Private);
        if (node.kind() == Kind::ClassDeclaration || node.kind() == Kind::MethodDeclaration && is_private())
            && let Some(name) = node.name().filter(|name| name.kind() == Kind::Identifier)
        {
            uses.named.entry(name.text()).or_default();
        }
        node.for_each_child(&mut |child| {
            declarations(child, uses);
            false
        });
    }
    fn visit(node: P<Node>, uses: &mut FileUses) {
        match node.kind() {
            Kind::Identifier => {
                if let Some(places) = uses.named.get_mut(node.text()) {
                    places.push(node);
                }
            }
            Kind::AsExpression | Kind::TypeAssertionExpression => {
                let value = skip_downwards(node);
                if uses.asserted.last() != Some(&value) {
                    uses.asserted.push(value);
                }
            }
            Kind::ElementAccessExpression => {
                let key = skip_downwards(node.as_element_access_expression().argument_expression);
                if !tsrs_ast::is_string_or_numeric_literal_like(key) {
                    uses.computed.push(node);
                }
            }
            _ => {}
        }
        node.for_each_child(&mut |child| {
            visit(child, uses);
            false
        });
    }
    let mut uses = FileUses::default();
    declarations(file, &mut uses);
    if !uses.named.is_empty() {
        visit(file, &mut uses);
    }
    uses
}

/// Those of the file, to be put back.
fn take_uses(state: &mut TransformState<'_>) -> FileUses {
    state.file_uses.take().unwrap_or_else(|| collect_uses(state.source_file.as_node()))
}

fn any(node: P<Node>, is_it: &mut dyn FnMut(P<Node>) -> bool) -> bool {
    is_it(node) || node.for_each_child(&mut |child| any(child, is_it))
}

/// `error(message, 2)`, `debug.info(1, "l")` and `debug.traceback()` count the functions around them, and one that Luau
/// inlines doesn't count.
fn counts_functions(node: P<Node>) -> bool {
    if node.kind() != Kind::CallExpression {
        return false;
    }
    let callee = skip_downwards(node.expression().expect("a call has a callee"));
    match callee.kind() {
        Kind::Identifier => callee.text() == "error" && node.arguments().len() > 1,
        Kind::PropertyAccessExpression => matches!(callee.name().map(|name| name.text()), Some("info" | "traceback")),
        _ => false,
    }
}

/// What the syntax of the method alone says.
fn is_plain_private_method(method: P<Node>) -> bool {
    method.kind() == Kind::MethodDeclaration
        && has_syntactic_modifier(method, ModifierFlags::Private)
        && !has_syntactic_modifier(method, ModifierFlags::Async)
        && method.body().is_some()
        && method.body_data().is_some_and(|body| body.asterisk_token.is_none())
        && method.postfix_token().is_none()
        && method
            .name()
            .is_some_and(|name| name.kind() == Kind::Identifier && rbxts_luau::is_valid_identifier(name.text()))
        && !method.parameters().iter().any(|p| p.name().is_some_and(tsrs_ast::is_this_identifier))
        && !any(method, &mut counts_functions)
}

fn declares(symbol: P<Symbol>, method: P<Node>) -> bool {
    symbol.declarations().contains(&method)
}

/// `this.name(…)`, or `Class.name(…)` for a static method, where `access` is `this.name`.
fn is_plain_call(state: &mut TransformState<'_>, class: P<Node>, access: P<Node>) -> bool {
    let receiver = access.as_property_access_expression().expression;
    let is_called = access.parent().is_some_and(|call| {
        call.kind() == Kind::CallExpression
            && call.expression() == Some(access)
            && call.question_dot_token().is_none()
            && access.question_dot_token().is_none()
    });
    is_called
        && match receiver.kind() {
            Kind::ThisKeyword => true,
            Kind::Identifier => {
                state.checker.get_symbol_at_location_exported(receiver).is_some_and(|symbol| declares(symbol, class))
            }
            _ => false,
        }
}

/// The name of a property where nothing can be a variable.
pub fn is_property_name(name: P<Node>) -> bool {
    let parent = name.parent().expect("an identifier has a parent");
    match parent.kind() {
        Kind::PropertyAccessExpression
        | Kind::MethodDeclaration
        | Kind::MethodSignature
        | Kind::PropertyDeclaration
        | Kind::PropertySignature
        | Kind::PropertyAssignment
        | Kind::EnumMember
        | Kind::JsxAttribute => parent.name() == Some(name),
        _ => false,
    }
}

/// Whether every use of the method's name in the file is a plain call, or nothing of this class, and there is a call.
fn is_only_called(state: &mut TransformState<'_>, class: P<Node>, method: P<Node>, places: &[P<Node>]) -> bool {
    let mut is_called = false;
    for &place in places {
        let parent = place.parent().expect("an identifier has a parent");
        match parent.kind() {
            Kind::PropertyAccessExpression if parent.name() == Some(place) => {
                match state.checker.get_symbol_at_location_exported(place) {
                    Some(symbol) if !declares(symbol, method) => {}
                    Some(_) if is_plain_call(state, class, parent) => is_called |= !is_ancestor_of(method, place),
                    _ => return false,
                }
            }
            // `const { cellOf } = this`, `({ cellOf } = this)`
            Kind::BindingElement | Kind::ShorthandPropertyAssignment | Kind::PropertyAssignment
                if is_ancestor_of(class, place) && is_in_pattern(parent) =>
            {
                return false;
            }
            _ => {}
        }
    }
    is_called
}

fn is_in_pattern(property: P<Node>) -> bool {
    let pattern = property.parent();
    pattern.is_some_and(|pattern| pattern.kind() == Kind::ObjectBindingPattern)
        || tsrs_ast::is_array_literal_or_object_literal_destructuring_pattern(pattern)
}

/// Something can call a method of the class by a name that is only known at run time: the class or an instance is given
/// another type, `this as unknown as Record<string, Callback>`, or is read with a key that can be one of `names`.
fn is_read_by_key(state: &mut TransformState<'_>, class: P<Node>, names: &[&'static str], uses: &FileUses) -> bool {
    let is_class = |state: &mut TransformState<'_>, value: P<Node>| {
        if value.kind() == Kind::ThisKeyword {
            return is_ancestor_of(class, value);
        }
        let t = state.checker.get_type_at_location(value);
        let t = state.checker.get_non_nullable_type(t);
        let t = state.checker.get_apparent_type_exported(t);
        let is_member_of = |symbol: P<Symbol>| {
            symbol.declarations().iter().any(|&declaration| declaration == class || declaration.parent() == Some(class))
        };
        t.symbol().is_some_and(is_member_of)
            || names.iter().any(|name| state.checker.get_property_of_type_exported(t, name).is_some_and(is_member_of))
    };
    uses.asserted.iter().any(|&value| is_class(state, value))
        || uses.computed.iter().any(|&access| {
            let access = access.as_element_access_expression();
            let key = state.checker.get_type_at_location(access.argument_expression);
            let is_other = |key: P<Type>| {
                key.flags().intersects(TypeFlags::NumberLike)
                    || string_literal_value(key).is_some_and(|key| !names.contains(&key))
            };
            let is_other_key =
                if key.is_union() { key.types().iter().all(|&key| is_other(key)) } else { is_other(key) };
            !is_other_key && is_class(state, access.expression)
        })
}

/// Whether the block around the class has room for its functions among Luau's 200 locals.
fn has_room(class: P<Node>) -> bool {
    let Some(block) = get_ancestor(class, is_block_like) else { return false };
    let mut locals = 0;
    for &statement in block.statements() {
        locals += declared_names(statement).len();
        if statement.kind() == Kind::ClassDeclaration {
            let is_private = |&&member: &&P<Node>| has_syntactic_modifier(member, ModifierFlags::Private);
            locals += statement.members().iter().filter(is_private).count();
        }
        if locals > MOST_LOCALS {
            return false;
        }
    }
    true
}

/// The functions that a method calls, or `None` if it uses `this` or `super` for something else.
fn called_methods(
    state: &mut TransformState<'_>,
    class: P<Node>,
    method: P<Node>,
    methods: &[P<Node>],
) -> Option<Vec<P<Node>>> {
    let mut called = Vec::new();
    let uses_self = any(method, &mut |node| match node.kind() {
        Kind::SuperKeyword => true,
        Kind::ThisKeyword | Kind::Identifier => {
            let access = node.parent().filter(|&parent| {
                parent.kind() == Kind::PropertyAccessExpression
                    && parent.as_property_access_expression().expression == node
            });
            let callee = access.and_then(|access| {
                let name = access.as_property_access_expression().name;
                if !methods.iter().any(|method| method.name().is_some_and(|n| n.text() == name.text())) {
                    return None;
                }
                let symbol = state.checker.get_symbol_at_location_exported(name)?;
                let callee = methods.iter().copied().find(|&method| declares(symbol, method))?;
                is_plain_call(state, class, access).then_some(callee)
            });
            called.extend(callee);
            node.kind() == Kind::ThisKeyword && callee.is_none()
        }
        _ => false,
    });
    (!uses_self).then_some(called)
}

/// The methods of `class` that are functions in the output, each after those that it calls. Records them for their
/// calls (`state.private_functions`).
pub fn find_private_functions(state: &mut TransformState<'_>, class: P<Node>) -> Vec<P<Node>> {
    let mut methods: Vec<P<Node>> = class.members().iter().copied().filter(|&m| is_plain_private_method(m)).collect();
    methods
        .retain(|m| !state.multi_transform_state.names_in_brackets.contains(m.name().expect("it has a name").text()));
    if methods.is_empty() || crate::plugins::dispatch::is_decorated(class) {
        return Vec::new();
    }
    let uses = take_uses(state);
    methods.retain(|&method| {
        let name = method.name().expect("it has a name").text();
        uses.named.get(name).is_some_and(|places| is_only_called(state, class, method, places))
    });
    let names: Vec<_> = methods.iter().map(|method| method.name().expect("it has a name").text()).collect();
    let found = if methods.is_empty() || is_read_by_key(state, class, &names, &uses) || !has_room(class) {
        Vec::new()
    } else {
        in_order(state, class, methods)
    };

    let uses = state.file_uses.insert(uses);
    for &method in &found {
        let name = method.name().expect("it has a name").text();
        // `const cell = this.cell(x)` would hide the function
        let is_free = is_usable_identifier(name)
            && name != "default"
            && uses.named[name].iter().all(|&place| is_property_name(place));
        let id = if is_free && uses.taken.insert(name) { create::any_id(name) } else { temp_id(name).into() };
        state.private_functions.insert(method, id);
    }
    found
}

/// Leaves out the methods that use `this`, and those that call each other: Luau can only inline what is written above.
fn in_order(state: &mut TransformState<'_>, class: P<Node>, mut methods: Vec<P<Node>>) -> Vec<P<Node>> {
    loop {
        let mut calls: Vec<(P<Node>, Vec<P<Node>>)> = Vec::new();
        for &method in &methods {
            if let Some(called) = called_methods(state, class, method, &methods) {
                calls.push((method, called));
            }
        }
        let mut ordered: Vec<P<Node>> = Vec::new();
        while let Some(next) = calls.iter().find(|(method, called)| {
            !ordered.contains(method) && called.iter().all(|callee| callee == method || ordered.contains(callee))
        }) {
            ordered.push(next.0);
        }
        if ordered.len() == methods.len() {
            return ordered;
        }
        methods.retain(|method| ordered.contains(method));
    }
}

/// The function that `access` calls, if the method of that name is one.
pub fn private_function_of(state: &mut TransformState<'_>, access: P<Node>) -> Option<AnyIdentifier> {
    if state.private_functions.is_empty() || access.kind() != Kind::PropertyAccessExpression {
        return None;
    }
    let symbol = state.checker.get_symbol_at_location_exported(access.as_property_access_expression().name)?;
    symbol.declarations().iter().find_map(|declaration| state.private_functions.get(declaration)).cloned()
}

/// Whether nothing but its own `new` can call the constructor of `class`: no other file sees the class, and this
/// file only makes instances of it and reads its members.
pub fn is_constructor_unseen(state: &mut TransformState<'_>, class: P<Node>) -> bool {
    let Some(name) = class.name().filter(|_| class.kind() == Kind::ClassDeclaration) else {
        return false;
    };
    let is_member_or_new = |place: P<Node>| {
        let parent = place.parent().expect("an expression has a parent");
        match parent.kind() {
            Kind::NewExpression => parent.expression() == Some(place),
            Kind::PropertyAccessExpression => {
                parent.expression() == Some(place)
                    && parent.name().is_none_or(|name| !matches!(name.text(), "constructor" | "prototype"))
            }
            _ => false,
        }
    };
    // `static make() { return this; }`
    let passes_itself = |&member: &P<Node>| {
        (tsrs_ast::has_static_modifier(member) || member.kind() == Kind::ClassStaticBlockDeclaration)
            && any(member, &mut |node| node.kind() == Kind::ThisKeyword && !is_member_or_new(node))
    };
    if has_syntactic_modifier(class, ModifierFlags::Export) || class.members().iter().any(passes_itself) {
        return false;
    }
    let uses = take_uses(state);
    let is_unseen = uses.named.get(name.text()).is_some_and(|places| {
        places.iter().all(|&place| {
            let parent = place.parent().expect("an identifier has a parent");
            let is_right_operand = || {
                let binary = parent.as_binary_expression();
                binary.operator_token.kind() == Kind::InstanceOfKeyword && binary.right() == place
            };
            place == name
                || is_member_or_new(place)
                || is_property_name(place)
                || matches!(parent.kind(), Kind::TypeReference | Kind::TypeQuery)
                || parent.kind() == Kind::BinaryExpression && is_right_operand()
        })
    });
    state.file_uses = Some(uses);
    is_unseen
}
