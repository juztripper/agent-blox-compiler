//! `nodes/binding/transformBindingName.ts`

use rbxts_luau::{AnyIdentifier, Stmt};
use tsrs_ast::{Kind, Node};
use tsrs_core::P;

use crate::classes::prereqs::{Prereqs, as_any_identifier, temp_id_expr};
use crate::classes::transform_state::TransformState;
use crate::nodes::binding::transform_array_binding_pattern::transform_array_binding_pattern;
use crate::nodes::binding::transform_object_binding_pattern::transform_object_binding_pattern;
use crate::nodes::expressions::transform_identifier::transform_identifier_defined;
use crate::nodes::transform_initializer::transform_initializer;
use crate::util::binding::name_from_type::name_from_type;

/// `transformBindingName`: the identifier a binding name declares (a catch variable, a loop variable). A pattern
/// binds a temporary instead, and its destructuring is pushed to `initializers`, after the default.
pub fn transform_binding_name(
    state: &mut TransformState<'_>,
    name: P<Node>,
    initializers: &mut Vec<Stmt>,
    initializer: Option<P<Node>>,
) -> AnyIdentifier {
    let is_identifier = name.kind() == Kind::Identifier;
    let id = if is_identifier {
        transform_identifier_defined(state, name)
    } else {
        temp_id_expr(name_from_type(state, name, "binding"))
    };
    if let Some(initializer) = initializer {
        initializers.push(transform_initializer(state, id.clone(), initializer));
    }

    if !is_identifier {
        let mut binding_prereqs = Prereqs::new();
        if name.kind() == Kind::ArrayBindingPattern {
            transform_array_binding_pattern(state, &mut binding_prereqs, name, id.clone());
        } else {
            transform_object_binding_pattern(state, &mut binding_prereqs, name, id.clone());
        }
        initializers.extend(binding_prereqs.statements);
    }
    as_any_identifier(id)
}
