//! rbxts-rs: whether anything but the `new` of a class can call its constructor. If not, `new` does what it does.

use rustc_hash::FxHashMap;
use tsrs_ast::{Kind, ModifierFlags, Node};
use tsrs_core::P;

use crate::classes::transform_state::TransformState;
use crate::util::traversal::has_syntactic_modifier;

/// Every identifier of the file that has the name of one of its classes.
fn class_uses(file: P<Node>) -> FxHashMap<&'static str, Vec<P<Node>>> {
    fn walk(node: P<Node>, visit: &mut dyn FnMut(P<Node>)) {
        visit(node);
        node.for_each_child(&mut |child| {
            walk(child, visit);
            false
        });
    }
    let mut uses: FxHashMap<_, Vec<_>> = FxHashMap::default();
    walk(file, &mut |node| {
        if node.kind() == Kind::ClassDeclaration
            && let Some(name) = node.name()
        {
            uses.entry(name.text()).or_default();
        }
    });
    walk(file, &mut |node| {
        if node.kind() == Kind::Identifier
            && let Some(places) = uses.get_mut(node.text())
        {
            places.push(node);
        }
    });
    uses
}

fn any(node: P<Node>, is_it: &mut dyn FnMut(P<Node>) -> bool) -> bool {
    is_it(node) || node.for_each_child(&mut |child| any(child, is_it))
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
    let file = state.source_file.as_node();
    let uses = state.class_uses.get_or_insert_with(|| class_uses(file));
    uses.get(name.text()).is_some_and(|places| {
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
    })
}
