//! `util/evaluation/bindings.ts`: which bindings closures can observe or reassign.

use std::rc::Rc;

use rustc_hash::FxHashSet;

use rbxts_luau::BindingKey;
use tsrs_ast::{Kind, Node, SourceFile, Symbol};
use tsrs_core::{LanguageVariant, P};

use crate::classes::transform_state::TransformState;
use crate::util::traversal::skip_upwards;

/// `JsxNamespaceUse`: how a file uses the namespace of its JSX factory (`React`) besides its JSX.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, PartialOrd, Ord)]
pub enum JsxNamespaceUse {
    /// Not at all.
    #[default]
    Implicit,
    /// Only for its members (`React.useState`).
    Member,
    /// As a value, which exposes the factory's table to arbitrary code.
    Escapes,
}

/// `BindingUsage`
#[derive(Default)]
pub struct BindingUsage {
    /// How the file uses the namespace of its JSX factory.
    pub jsx_namespace_use: JsxNamespaceUse,
    /// Bindings of the file used in another function than the one declaring them.
    pub captured: FxHashSet<P<Symbol>>,
    /// Those of them assigned there.
    pub written_by_closure: FxHashSet<P<Symbol>>,
}

/// `getExecutionScope`: the function whose call runs `node`, or nothing for the file itself.
pub fn execution_scope(mut node: P<Node>) -> Option<P<Node>> {
    while let Some(parent) = node.parent() {
        // computed method names run in the enclosing scope
        // instance field initializers run inside the generated constructor
        if (tsrs_ast::is_function_like(Some(parent)) && node.kind() != Kind::ComputedPropertyName)
            || (parent.kind() == Kind::PropertyDeclaration
                && parent.initializer() == Some(node)
                && !tsrs_ast::has_static_modifier(parent))
        {
            return Some(parent);
        }
        node = parent;
    }
    None
}

fn visit(
    state: &mut TransformState<'_>,
    source_file: P<SourceFile>,
    jsx_namespace: Option<&str>,
    node: P<Node>,
    usage: &mut BindingUsage,
) {
    if node.kind() == Kind::Identifier {
        let symbol = match node.parent() {
            Some(p) if p.kind() == Kind::ShorthandPropertyAssignment => {
                state.checker.get_shorthand_assignment_value_symbol(Some(p))
            }
            _ => state.checker.get_symbol_at_location_exported(node),
        };
        let declaration = symbol.and_then(|symbol| symbol.value_declaration());
        // an explicit reference can replace a member or expose the factory table to arbitrary code
        if Some(node.text()) == jsx_namespace
            && node.parent() != declaration
            && let Some(parent) = node.parent()
            && parent.kind() != Kind::ModuleDeclaration
        {
            let namespace_use = if parent.kind() == Kind::PropertyAccessExpression {
                JsxNamespaceUse::Member
            } else {
                JsxNamespaceUse::Escapes
            };
            usage.jsx_namespace_use = usage.jsx_namespace_use.max(namespace_use);
        }
        if let Some(symbol) = symbol
            && let Some(declaration) = declaration
            && tsrs_ast::get_source_file_of_node(declaration) == Some(source_file)
            && execution_scope(declaration) != execution_scope(node)
        {
            usage.captured.insert(symbol);
            if tsrs_ast::is_assignment_target(skip_upwards(node)) {
                usage.written_by_closure.insert(symbol);
            }
        }
    }
    node.for_each_child(&mut |child| {
        visit(state, source_file, jsx_namespace, child, usage);
        false
    });
}

/// `getBindingUsage`
pub fn get_binding_usage(state: &mut TransformState<'_>, source_file: P<SourceFile>) -> Rc<BindingUsage> {
    if let Some(usage) = state.multi_transform_state.binding_usage_by_source_file.get(&source_file) {
        return Rc::clone(usage);
    }
    let mut usage = BindingUsage::default();
    let jsx_namespace = (source_file.language_variant() == LanguageVariant::JSX)
        .then(|| state.checker.get_jsx_namespace_exported(source_file.as_node()));
    visit(state, source_file, jsx_namespace.as_deref(), source_file.as_node(), &mut usage);
    let usage = Rc::new(usage);
    state.multi_transform_state.binding_usage_by_source_file.insert(source_file, Rc::clone(&usage));
    usage
}

/// `getBindingKey`: unknown callees can only rebind a local if some closure has access to it.
pub fn get_binding_key(state: &mut TransformState<'_>, symbol: P<Symbol>, reference: P<Node>) -> BindingKey {
    if let Some(&key) = state.multi_transform_state.binding_keys.get(&symbol) {
        return key;
    }
    let source_file = tsrs_ast::get_source_file_of_node(reference).expect("a reference has a source file");
    let usage = get_binding_usage(state, source_file);
    let external = symbol.value_declaration().is_none_or(|d| tsrs_ast::get_source_file_of_node(d) != Some(source_file));
    let key = BindingKey {
        id: P::addr(symbol) as u64,
        captured: external || usage.captured.contains(&symbol),
        written_by_closure: external || usage.written_by_closure.contains(&symbol),
    };
    state.multi_transform_state.binding_keys.insert(symbol, key);
    key
}
