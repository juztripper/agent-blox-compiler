//! `nodes/jsx/transformJsx.ts`

use rbxts_luau::{Expr, Stmt, create};
use tsrs_ast::{Kind, ModifierFlags, Node, Symbol, SymbolFlags};
use tsrs_core::P;

use crate::classes::prereqs::Prereqs;
use crate::classes::transform_state::TransformState;
use crate::nodes::jsx::transform_jsx_attributes::transform_jsx_attributes;
use crate::nodes::jsx::transform_jsx_children::{get_jsx_children, transform_jsx_child};
use crate::nodes::jsx::transform_jsx_tag_name::{mark_component_member, transform_jsx_tag_name};
use crate::nodes::transform_entity_name::transform_entity_name;
use crate::util::convert_to_indexable_expression::convert_to_indexable_expression;
use crate::util::ensure_transform_order::ensure_jsx_order;
use crate::util::evaluation::bindings::{JsxNamespaceUse, get_binding_key, get_binding_usage};
use crate::util::evaluation::effects::{effects_commute, get_jsx_effects, get_jsx_effects_of_statements};
use crate::util::evaluation::facts::mark_binding;
use crate::util::traversal::{has_syntactic_modifier, skip_downwards, source_file_of};

/// `bindJsxIdentifier`: synthetic JSX names carry no symbol, so they are resolved at the use site.
fn bind_jsx_identifier(state: &mut TransformState<'_>, node: P<Node>, id: &mut Expr) -> Option<P<Symbol>> {
    let Expr::Identifier(identifier) = &*id else { return None };
    let symbol = state.checker.resolve_name_exported(&identifier.name, node, SymbolFlags::Value, false)?;
    let key = get_binding_key(state, symbol, node);
    mark_binding(id, symbol, key);
    Some(symbol)
}

/// `needsFactoryCapture`: whether the element's own statements could change what the factory reads as.
fn needs_factory_capture(
    state: &mut TransformState<'_>,
    node: P<Node>,
    factory: &mut Expr,
    statements: &[Stmt],
) -> bool {
    let effects = get_jsx_effects_of_statements(statements);
    let symbol = match &mut *factory {
        Expr::PropertyAccess(access) => bind_jsx_identifier(state, node, &mut access.expression),
        factory => bind_jsx_identifier(state, node, factory),
    };

    if let (Some(symbol), Expr::PropertyAccess(access)) = (symbol, &*factory)
        && let Some(declaration) = state.checker.skip_alias(symbol).value_declaration()
    {
        let file = source_file_of(node);
        let is_own = source_file_of(declaration) == file;
        let usage = get_binding_usage(state, file).jsx_namespace_use;
        if matches!(declaration.kind(), Kind::ModuleDeclaration | Kind::SourceFile) {
            // the factory is a function of a namespace that nothing here writes to. rbxts-rs: that goes for an imported
            // library as well (`React.createElement`), which roblox-ts reads into a local for every such element
            if !is_own
                || (usage == JsxNamespaceUse::Implicit
                    && !has_syntactic_modifier(declaration, ModifierFlags::Export | ModifierFlags::Ambient))
            {
                let namespace = state.checker.get_type_of_symbol_exported(symbol);
                let member = state.checker.get_property_of_type_exported(namespace, &access.name);
                if member.is_some_and(|member| member.flags().intersects(SymbolFlags::Function)) {
                    return false;
                }
            }
            if usage != JsxNamespaceUse::Escapes || !is_own {
                return effects.writes_heap;
            }
        }
        if usage != JsxNamespaceUse::Escapes
            && declaration.kind() == Kind::VariableDeclaration
            && declaration
                .initializer()
                .is_some_and(|init| skip_downwards(init).kind() == Kind::ObjectLiteralExpression)
        {
            return effects.writes_heap || !effects_commute(&get_jsx_effects(&access.expression), &effects);
        }
    }

    !effects_commute(&get_jsx_effects(factory), &effects)
}

/// The fragment component: the file's `@jsxFrag` pragma, else the `jsxFragmentFactory` option, else `Fragment`.
fn transform_fragment_factory(state: &mut TransformState<'_>, node: P<Node>) -> Expr {
    // getJsxFragmentFactoryEntity() doesn't seem to default to "Fragment".. but the typechecker does, so we should
    // follow that behavior
    let mut fragment = match state.resolver.get_jsx_fragment_factory_entity(state.checker, node) {
        Some(entity) => convert_to_indexable_expression(transform_entity_name(state, entity)),
        None => create::id("Fragment"),
    };
    if let Expr::PropertyAccess(access) = &mut fragment {
        let namespace = bind_jsx_identifier(state, node, &mut access.expression);
        mark_component_member(state, namespace, &mut fragment);
    } else {
        bind_jsx_identifier(state, node, &mut fragment);
    }
    fragment
}

/// `transformJsx`: `factory(tag, props, ...children)` for an element or a fragment, with `nil` props when there are
/// children but no props.
pub fn transform_jsx(state: &mut TransformState<'_>, prereqs: &mut Prereqs, node: P<Node>) -> Expr {
    // the file's `@jsx` pragma, else the `jsxFactory` option, else `React.createElement`
    let entity =
        state.resolver.get_jsx_factory_entity(state.checker, node).expect("Expected jsxFactoryEntity to be defined");
    let mut factory = convert_to_indexable_expression(transform_entity_name(state, entity));

    // the tag (none for a fragment), the props and the children
    let (tag, props, children) = match node.kind() {
        Kind::JsxElement => {
            let element = node.as_jsx_element();
            let opening = element.opening_element().as_jsx_opening_element();
            (Some(opening.tag_name()), Some(opening.attributes()), element.children().nodes())
        }
        Kind::JsxSelfClosingElement => {
            let element = node.as_jsx_self_closing_element();
            (Some(element.tag_name()), Some(element.attributes()), &[][..])
        }
        _ => (None, None, node.children().nodes()),
    };
    let children = get_jsx_children(state, children);
    let props = props.filter(|props| !props.properties().is_empty());

    // order the tag, props and children together before moving work past the factory; a fragment stands for its tag
    let mut args = vec![tag.unwrap_or(node)];
    args.extend(props);
    args.extend(&children);
    let mut args_prereqs = Prereqs::new();
    let mut expressions = ensure_jsx_order(state, &mut args_prereqs, &args, &mut |state, prereqs, arg| {
        if arg == node {
            transform_fragment_factory(state, node)
        } else if Some(arg) == tag {
            transform_jsx_tag_name(state, prereqs, arg)
        } else if Some(arg) == props {
            transform_jsx_attributes(state, prereqs, arg)
        } else {
            transform_jsx_child(state, prereqs, arg)
        }
    });

    if props.is_none() && !children.is_empty() {
        expressions.insert(1, create::nil());
    }
    if !args_prereqs.statements.is_empty() && needs_factory_capture(state, node, &mut factory, &args_prereqs.statements)
    {
        factory = prereqs.push_to_var(factory, "fn");
    }
    prereqs.push_list(args_prereqs.statements);
    create::call(factory, expressions)
}
