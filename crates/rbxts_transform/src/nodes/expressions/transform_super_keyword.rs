//! `nodes/expressions/transformSuperKeyword.ts`

use rbxts_luau::{Expr, globals};
use tsrs_ast::{Kind, Node};
use tsrs_core::P;

use crate::classes::transform_state::TransformState;

/// The class that `super` at `node` is about. What a class needs to be made (`class A extends super.Base`, the name in
/// `[super.key]()`, decorators) belongs to the class around it.
fn class_of_super(node: P<Node>) -> Option<P<Node>> {
    let mut is_outside = false;
    let mut current = node.parent();
    while let Some(node) = current {
        let is_name_of_member = || {
            node.kind() == Kind::ComputedPropertyName
                && node.parent().and_then(|member| member.parent()).is_some_and(tsrs_ast::is_class_like)
        };
        match node.kind() {
            Kind::HeritageClause | Kind::Decorator => is_outside = true,
            _ if is_name_of_member() => is_outside = true,
            Kind::ClassDeclaration | Kind::ClassExpression if !std::mem::take(&mut is_outside) => return Some(node),
            _ => {}
        }
        current = node.parent();
    }
    None
}

/// `transformSuperKeyword`: `super`, the local the class boilerplate binds to the base class.
///
/// rbxts-rs: or the base class itself, if its name means it everywhere in the class.
pub fn transform_super_keyword(state: &TransformState<'_>, node: P<Node>) -> Expr {
    class_of_super(node).and_then(|class| state.base_classes.get(&class).cloned()).unwrap_or_else(globals::super_)
}
