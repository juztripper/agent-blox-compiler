//! `nodes/expressions/transformIdentifier.ts`

use rbxts_luau::{Expr, create};
use tsrs_ast::{Kind, ModifierFlags, Node, NodeFlags, Symbol, SymbolFlags};
use tsrs_core::P;

use crate::classes::macro_manager::symbol_names;
use crate::classes::transform_state::TransformState;
use crate::shared::diagnostics::errors;
use crate::util::convert_to_indexable_expression::convert_to_indexable_expression;
use crate::util::evaluation::bindings::get_binding_key;
use crate::util::evaluation::builtins::try_mark_builtin_library;
use crate::util::evaluation::facts::{mark_binding, set_call_effects};
use crate::util::symbols::{get_extends_node, is_block_like, is_namespace, is_symbol_mutable, local_identifier};
use crate::util::traversal::{
    get_ancestor, has_declare_modifier, has_syntactic_modifier, is_ancestor_of, skip_downwards, skip_upwards,
};
use crate::util::types::get_first_construct_symbol;

/// The symbol an identifier refers to: for a shorthand property `{ a }`, the value `a`.
pub fn identifier_symbol(state: &mut TransformState<'_>, node: P<Node>) -> Option<P<Symbol>> {
    match node.parent() {
        Some(parent) if parent.kind() == Kind::ShorthandPropertyAssignment => {
            state.checker.get_shorthand_assignment_value_symbol(Some(parent))
        }
        _ => state.checker.get_symbol_at_location_exported(node),
    }
}

/// `transformIdentifierDefined`: the identifier as a Luau name, with its binding facts.
pub fn transform_identifier_defined(state: &mut TransformState<'_>, node: P<Node>) -> Expr {
    let symbol = identifier_symbol(state, node).expect("a defined identifier has a symbol");

    let mut identifier = local_identifier(state, symbol, node.text());
    if !identifier.is_any_identifier() {
        return identifier;
    }
    let key = get_binding_key(state, symbol, node);
    mark_binding(&mut identifier, symbol, key);
    try_mark_builtin_library(state, node, &mut identifier);
    if let Some(effects) = state.multi_transform_state.function_effects.get(&symbol).cloned() {
        set_call_effects(&mut identifier, effects);
    }
    identifier
}

fn get_ancestor_which_is_child_of(parent: P<Node>, mut node: P<Node>) -> Option<P<Node>> {
    while let Some(p) = node.parent()
        && p != parent
    {
        node = p;
    }
    node.parent().map(|_| node)
}

/// `symbol.valueDeclaration` does not point to imports.
pub(crate) fn get_declaration_from_import(symbol: P<Symbol>) -> Option<P<Node>> {
    symbol.declarations().iter().copied().find(|&d| get_ancestor(d, tsrs_ast::is_any_import_syntax).is_some())
}

/// The node is inside of the function that `const name = () => …` declares. (An `async` one is a value: the function goes
/// to `TS.async`.)
fn is_in_own_function(declaration: P<Node>, node: P<Node>) -> bool {
    declaration.kind() == Kind::VariableDeclaration
        && declaration.as_variable_declaration().name.kind() == Kind::Identifier
        && declaration.parent().is_some_and(|list| list.flags().intersects(NodeFlags::Const))
        && declaration.as_variable_declaration().initializer().map(skip_downwards).is_some_and(|function| {
            matches!(function.kind(), Kind::ArrowFunction | Kind::FunctionExpression)
                && !has_syntactic_modifier(function, ModifierFlags::Async)
                && is_ancestor_of(function, node)
        })
}

fn check_identifier_hoist(state: &mut TransformState<'_>, node: P<Node>, symbol: P<Symbol>) {
    if state.is_hoisted.contains_key(&symbol) {
        return;
    }

    let Some(declaration) = symbol.value_declaration().or_else(|| get_declaration_from_import(symbol)) else {
        return;
    };

    // parameters cannot be hoisted
    if get_ancestor(declaration, |n| n.kind() == Kind::Parameter).is_some()
        || declaration.kind() == Kind::ShorthandPropertyAssignment
    {
        return;
    }

    // class expressions can self refer
    if tsrs_ast::is_class_like(declaration) && is_ancestor_of(declaration, node) {
        return;
    }

    let Some(declaration_statement) = get_ancestor(declaration, tsrs_ast::is_statement) else { return };
    if declaration_statement.kind() == Kind::TryStatement {
        return;
    }
    if declaration_statement.kind() == Kind::ForStatement {
        // rbxts-rs: `for (let f = () => f(); …)`, whose function uses the variable before its declaration is complete
        if let Some(initializer) = declaration_statement.as_for_statement().initializer
            && is_ancestor_of(initializer, node)
            && get_ancestor(declaration, |n| n.kind() == Kind::VariableDeclaration)
                .is_some_and(|declaration| node.end() <= declaration.end())
        {
            state.hoists_by_statement.entry(initializer).or_default().push(node);
            state.is_hoisted.insert(symbol, true);
        }
        return;
    }
    // rbxts-rs: `declare` says that the name is a global, which a local would hide
    if tsrs_ast::can_have_modifiers(declaration_statement) && has_declare_modifier(declaration_statement) {
        return;
    }
    if declaration_statement.kind() == Kind::ForOfStatement {
        // a default can create a closure over a binding that has not been initialized yet
        if is_ancestor_of(declaration_statement.as_for_in_or_of_statement().initializer, node) {
            state.is_hoisted.insert(symbol, true);
        }
        return;
    }

    let Some(mut parent) = declaration_statement.parent() else { return };
    if !is_block_like(parent) {
        return;
    }

    // rbxts-rs: the functions that are lowered before the first clause of a switch (`order_case_functions`) come before
    // everything else that its clauses declare
    let mut case_function = None;
    if matches!(parent.kind(), Kind::CaseClause | Kind::DefaultClause)
        && let Some(case_block) = parent.parent()
        && let Some(functions) = state.statement_orders.get(&case_block)
    {
        let function = get_ancestor(node, |n| functions.contains(&n));
        match (function, functions.contains(&declaration_statement)) {
            (None, false) => {}
            (None, true) => return,
            (Some(function), false) => {
                state.hoists_by_statement.entry(function).or_default().push(node);
                state.is_hoisted.insert(symbol, true);
                return;
            }
            (Some(function), true) => {
                parent = case_block;
                case_function = Some(function);
            }
        }
    }

    let Some(sibling) = case_function.or_else(|| get_ancestor_which_is_child_of(parent, node)) else { return };
    if !tsrs_ast::is_statement(sibling) {
        return;
    }

    let statements = state.statements_in_order(parent);
    let declaration_idx = statements.iter().position(|&s| s == declaration_statement);
    let sibling_idx = statements.iter().position(|&s| s == sibling);

    // `indexOf` gives -1 when absent
    let as_index = |i: Option<usize>| i.map_or(-1, |i| i as isize);
    let (declaration_idx, sibling_idx) = (as_index(declaration_idx), as_index(sibling_idx));
    if sibling_idx > declaration_idx {
        return;
    }

    if sibling_idx == declaration_idx {
        // rbxts-rs: `const f = () => f()` is a `local function`
        if is_in_own_function(declaration, node) {
            state.self_references.insert(symbol);
            return;
        }
        // rbxts-rs: a name that an earlier part of the statement declares: `const a = 1, b = () => a`
        if get_ancestor(declaration, |n| n.kind() == Kind::VariableDeclaration)
            .is_some_and(|declaration| declaration.end() <= node.pos())
        {
            return;
        }

        // non-async function declarations, class declarations, and variable statements can self refer
        let self_reference = match declaration_statement.kind() {
            Kind::FunctionDeclaration => !has_syntactic_modifier(declaration_statement, ModifierFlags::Async),
            Kind::ClassDeclaration => true,
            Kind::VariableStatement => {
                get_ancestor(node, |n| tsrs_ast::is_statement(n) || tsrs_ast::is_function_like_declaration(n))
                    == Some(declaration_statement)
            }
            _ => false,
        };
        if self_reference {
            return;
        }
    }

    state.hoists_by_statement.entry(sibling).or_default().push(node);
    state.is_hoisted.insert(symbol, true);
}

/// `transformIdentifier`
pub fn transform_identifier(state: &mut TransformState<'_>, node: P<Node>) -> Expr {
    // synthetic nodes have no parents or symbols, so skip all the symbol-related logic
    if node.parent().is_none() || node.pos().is_synthetic() {
        return create::id(node.text());
    }

    let Some(symbol) = identifier_symbol(state, node) else {
        // TypeScript reports an unknown name, except in JavaScript
        assert!(tsrs_ast::is_in_js_file(Some(node)), "an identifier has a symbol");
        state.add_diagnostic(errors::no_unknown_name_in_java_script(node));
        return Expr::None;
    };
    // rbxts-rs: a reference the compiler compiles keeps its import through plugin elision requests
    crate::plugins::dispatch::note_alias_reference(state, node, symbol);

    if state.checker.is_undefined_symbol(symbol) {
        return Expr::Nil;
    } else if state.checker.is_arguments_symbol(symbol) {
        state.add_diagnostic(errors::no_arguments(node));
    } else if symbol == state.macro_manager.get_symbol_or_throw(symbol_names::GLOBAL_THIS) {
        state.add_diagnostic(errors::no_global_this(node));
    } else if Some(symbol) == state.macro_manager.get_symbol(symbol_names::SYMBOL) {
        // rbxts-rs: roblox-ts writes `Symbol.iterator`, and there is no such global
        state.add_diagnostic(errors::no_symbol(node));
    }

    if let Some(r#macro) = state.macro_manager.get_identifier_macro(state.checker, symbol) {
        return (r#macro.transform)(state, node);
    }

    if let Some(construct_symbol) = get_first_construct_symbol(state, node)
        && state.macro_manager.get_constructor_macro(construct_symbol).is_some()
    {
        let class = node.parent().and_then(|p| p.parent()).and_then(|p| p.parent());
        let is_class_extends_node = class.is_some_and(|c| {
            tsrs_ast::is_class_like(c) && get_extends_node(c).and_then(|e| e.expression()) == Some(node)
        });
        if is_class_extends_node {
            state.add_diagnostic(errors::no_macro_extends(node));
        } else {
            state.add_diagnostic(errors::no_constructor_macro_without_new(node));
        }
    }

    let parent = skip_upwards(node).parent().expect("an identifier has a parent");
    let is_callee =
        parent.kind() == Kind::CallExpression && parent.expression().is_some_and(|e| skip_downwards(e) == node);
    let is_call_macro = state.macro_manager.get_call_macro(state.checker, symbol).is_some();
    if !is_callee && is_call_macro {
        state.add_diagnostic(errors::no_index_without_call(node));
        return Expr::None;
    }

    // exit here for export let so we don't check hoist later
    if let Some(value_declaration) = symbol.value_declaration()
        && tsrs_ast::get_source_file_of_node(value_declaration) == tsrs_ast::get_source_file_of_node(node)
        && get_ancestor(value_declaration, |n| n.kind() == Kind::ModuleDeclaration && !is_namespace(n)).is_none()
        && let Some(export_access) = state.get_module_id_property_access(symbol)
        && is_symbol_mutable(state, symbol)
    {
        return export_access;
    }

    // rbxts-rs: a rest parameter without a table, for a plugin that compiles the argument of `f(...args)` itself
    if state.forwarded_rests.contains(&symbol) {
        return create::array(vec![create::var_args()]);
    }

    // rbxts-rs: `a` in `enum E { a = f(), b = a + 1 }` is `E.a` (roblox-ts reads a variable that doesn't exist)
    if symbol.flags().intersects(SymbolFlags::EnumMember)
        && let Some(member) = symbol.value_declaration()
        && let Some(declaration) = member.parent().filter(|parent| parent.kind() == Kind::EnumDeclaration)
    {
        let table = transform_identifier_defined(state, declaration.as_enum_declaration().name);
        return create::computed_index(convert_to_indexable_expression(table), create::string(node.text()));
    }

    check_identifier_hoist(state, node, symbol);

    let identifier = transform_identifier_defined(state, node);
    if !is_call_macro && matches!(&identifier, Expr::Identifier(id) if !rbxts_luau::is_valid_identifier(&id.name)) {
        // rbxts-rs: a `declare`d global, as every variable has a valid name by now (roblox-ts crashes)
        state.add_diagnostic(errors::no_invalid_identifier(node));
    }
    identifier
}
