//! `nodes/expressions/transformBinaryExpression.ts`

use rbxts_luau::{AssignmentOperator, BinaryOperator, Expr, create};
use tsrs_ast::{Kind, Node};
use tsrs_core::P;

use crate::classes::prereqs::Prereqs;
use crate::classes::transform_state::TransformState;
use crate::nodes::binding::transform_array_assignment_pattern::transform_array_assignment_pattern;
use crate::nodes::binding::transform_object_assignment_pattern::transform_object_assignment_pattern;
use crate::nodes::binding::transform_optimized_array_assignment_pattern::transform_optimized_array_assignment_pattern;
use crate::nodes::expressions::transform_expression::transform_expression;
use crate::nodes::statements::transform_expression_statement::transform_expression_statement_inner;
use crate::nodes::transform_initializer::transform_initializer;
use crate::nodes::transform_logical::{transform_logical, transform_logical_statement};
use crate::nodes::transform_logical_or_coalescing_assignment_expression::transform_logical_or_coalescing_assignment_expression;
use crate::nodes::transform_writable::{transform_writable_assignment, transform_writable_expression};
use crate::shared::diagnostics::errors;
use crate::util::add_one_if_array_type::add_one_if_array_type;
use crate::util::array_binding_pattern_contains_hoists::array_like_expression_contains_spread;
use crate::util::binding::get_assignment_pattern_type::type_of_assignment_pattern;
use crate::util::binding::object_accessor::object_accessor;
use crate::util::convert_to_indexable_expression::convert_to_indexable_expression;
use crate::util::create_binary_from_operator::{
    create_assignment_expression, create_binary_from_operator, create_bitwise_from_operator,
    create_compound_assignment_expression, get_assignable_value, get_simple_assignment_operator, is_bitwise_operator,
};
use crate::util::ensure_transform_order::ensure_transform_order;
use crate::util::symbols::is_used_as_statement;
use crate::util::traversal::skip_downwards;
use crate::util::types::{is_definitely_type, is_number_type, is_possibly_type, is_roblox_type, is_string_type};
use crate::util::validate_not_any::validate_not_any_type;

/// `tryTransformOptimizedObjectAssignmentPattern`: `({ a } = rhs)` with one named property and an identifier target
/// assigns `a = rhs.a` directly.
fn try_transform_optimized_object_assignment_pattern(
    state: &mut TransformState<'_>,
    prereqs: &mut Prereqs,
    assignment_pattern: P<Node>,
    rhs: &Expr,
) -> bool {
    let properties = assignment_pattern.properties();
    if properties.len() != 1 {
        return false;
    }

    let property = properties[0];
    let shorthand = property.kind() == Kind::ShorthandPropertyAssignment;
    if !(shorthand || property.kind() == Kind::PropertyAssignment) {
        return false;
    }
    let name = if shorthand {
        property.as_shorthand_property_assignment().name()
    } else {
        property.as_property_assignment().name()
    };
    if name.kind() != Kind::Identifier {
        return false;
    }

    let (mut target, mut initializer) = if shorthand {
        (name, property.as_shorthand_property_assignment().object_assignment_initializer())
    } else {
        (property.as_property_assignment().initializer(), None)
    };
    if target.kind() == Kind::BinaryExpression {
        let binary = target.as_binary_expression();
        initializer = Some(skip_downwards(binary.right()));
        target = skip_downwards(binary.left);
    }

    // property and indexed targets can evaluate before an inline receiver
    if target.kind() != Kind::Identifier {
        return false;
    }

    let receiver_type = type_of_assignment_pattern(state, assignment_pattern);
    let value =
        object_accessor(state, prereqs, convert_to_indexable_expression(rhs.clone()), receiver_type, name).value;
    let writable = transform_writable_expression(state, prereqs, target, initializer.is_some());
    prereqs.push(create::assignment(writable.clone(), AssignmentOperator::Assign, value));
    if let Some(initializer) = initializer {
        let statement = transform_initializer(state, writable, initializer);
        prereqs.push(statement);
    }

    true
}

/// rbxts-rs: `left, right`, with the left side as a statement. roblox-ts takes its value: `local _original = i` for the
/// `i++` of `i++, j++`.
pub fn transform_comma(state: &mut TransformState<'_>, prereqs: &mut Prereqs, left: P<Node>, right: P<Node>) -> Expr {
    prereqs.push_list(transform_expression_statement_inner(state, left));
    if is_used_as_statement(state, right) {
        prereqs.push_list(transform_expression_statement_inner(state, right));
        return Expr::None;
    }
    transform_expression(state, prereqs, right)
}

/// `transformBinaryExpression`
pub fn transform_binary_expression(state: &mut TransformState<'_>, prereqs: &mut Prereqs, node: P<Node>) -> Expr {
    let binary = node.as_binary_expression();
    let operator_kind = binary.operator_token.kind();
    let (left_node, right_node) = (binary.left, binary.right());

    validate_not_any_type(state, left_node);
    validate_not_any_type(state, right_node);

    // banned
    if operator_kind == Kind::EqualsEqualsToken {
        state.add_diagnostic(errors::no_equals_equals(node));
        return Expr::None;
    } else if operator_kind == Kind::ExclamationEqualsToken {
        state.add_diagnostic(errors::no_exclamation_equals(node));
        return Expr::None;
    }

    // logical
    if matches!(operator_kind, Kind::AmpersandAmpersandToken | Kind::BarBarToken | Kind::QuestionQuestionToken) {
        return if is_used_as_statement(state, node) {
            transform_logical_statement(state, prereqs, operator_kind, left_node, right_node)
        } else {
            transform_logical(state, prereqs, node)
        };
    }

    if operator_kind == Kind::CommaToken {
        return transform_comma(state, prereqs, left_node, right_node);
    }

    // rbxts-rs: an assignment to `receiver.key` a plugin claims (docs/design.md, "Plugins")
    if tsrs_ast::is_assignment_operator(operator_kind)
        && let Some(claimed) = crate::plugins::dispatch::claim_assignment(state, prereqs, node)
    {
        return claimed;
    }

    if tsrs_ast::is_logical_or_coalescing_assignment_expression(node) {
        return transform_logical_or_coalescing_assignment_expression(state, prereqs, node, false);
    }

    if tsrs_ast::is_assignment_operator(operator_kind) {
        // in destructuring, the right-hand side must be executed first
        if left_node.kind() == Kind::ArrayLiteralExpression {
            let right_exp = transform_expression(state, prereqs, right_node);

            // optimize empty array destructure
            if left_node.elements().is_empty() {
                if is_used_as_statement(state, node) && matches!(&right_exp, Expr::Array(members) if members.is_empty())
                {
                    return Expr::None;
                }
                return right_exp;
            }

            if matches!(&right_exp, Expr::Array(members) if !members.is_empty())
                && is_used_as_statement(state, node)
                && !array_like_expression_contains_spread(left_node)
            {
                let Expr::Array(members) = right_exp else { unreachable!() };
                transform_optimized_array_assignment_pattern(state, prereqs, left_node, members);
                return Expr::None;
            }

            let parent_id = prereqs.push_to_var(right_exp, "binding");
            transform_array_assignment_pattern(state, prereqs, left_node, parent_id.clone());
            return parent_id;
        } else if left_node.kind() == Kind::ObjectLiteralExpression {
            let right_exp = transform_expression(state, prereqs, right_node);

            // optimize empty object destructure
            if left_node.properties().is_empty() {
                if is_used_as_statement(state, node) && matches!(&right_exp, Expr::Map(fields) if fields.is_empty()) {
                    return Expr::None;
                }
                return right_exp;
            }

            // a used assignment expression must still return the original receiver
            if is_used_as_statement(state, node)
                && try_transform_optimized_object_assignment_pattern(state, prereqs, left_node, &right_exp)
            {
                return Expr::None;
            }

            let parent_id = prereqs.push_to_var(right_exp, "binding");
            transform_object_assignment_pattern(state, prereqs, left_node, parent_id.clone());
            return parent_id;
        }

        let writable_type = state.get_type(left_node);
        let value_type = state.get_type(right_node);
        let operator = get_simple_assignment_operator(state, writable_type, operator_kind, value_type);
        let assignment = transform_writable_assignment(
            state,
            prereqs,
            left_node,
            right_node,
            true,
            operator != Some(rbxts_luau::AssignmentOperator::Assign),
        );
        return match operator {
            Some(operator) => {
                let value = get_assignable_value(state, operator, assignment.value, value_type);
                let readable = (!assignment.readable_is_writable).then_some(assignment.readable);
                create_assignment_expression(prereqs, assignment.writable, operator, value, readable)
            }
            None => create_compound_assignment_expression(
                state,
                prereqs,
                assignment.writable,
                writable_type,
                assignment.readable,
                operator_kind,
                assignment.value,
                value_type,
            ),
        };
    }

    if is_bitwise_operator(operator_kind) {
        return create_bitwise_from_operator(state, prereqs, operator_kind, node);
    }

    let mut ordered = ensure_transform_order(state, prereqs, &[left_node, right_node]).into_iter();
    let left = ordered.next().expect("left");
    let right = ordered.next().expect("right");

    if operator_kind == Kind::InKeyword {
        // rbxts-rs: `0 in list` is about the first element, as in `list[0]`; roblox-ts looks at `list[0]` of Luau
        let (left_type, right_type) = (state.get_type(left_node), state.get_type(right_node));
        let is_index = is_definitely_type(state, left_type, &[&is_number_type]);
        let left = if is_index { add_one_if_array_type(state, node, right_type, left) } else { left };
        return create::binary(
            create::computed_index(convert_to_indexable_expression(right), left),
            BinaryOperator::Ne,
            Expr::Nil,
        );
    } else if operator_kind == Kind::InstanceOfKeyword {
        let right_type = state.get_type(right_node);
        if is_possibly_type(state, right_type, &[&is_roblox_type]) {
            state.add_diagnostic(errors::no_roblox_symbol_instanceof(right_node));
        }
        let callee = state.ts(node, "instanceof");
        return create::call(callee, vec![left, right]);
    }

    let left_type = state.get_type(left_node);
    let right_type = state.get_type(right_node);

    if matches!(
        operator_kind,
        Kind::LessThanToken | Kind::LessThanEqualsToken | Kind::GreaterThanToken | Kind::GreaterThanEqualsToken
    ) {
        let left_ok = is_definitely_type(state, left_type, &[&is_string_type])
            || is_definitely_type(state, left_type, &[&is_number_type]);
        // roblox-ts checks the left type's number-ness twice here; kept as written
        let right_ok = is_definitely_type(state, right_type, &[&is_string_type])
            || is_definitely_type(state, left_type, &[&is_number_type]);
        if !left_ok || !right_ok {
            state.add_type_diagnostic(errors::no_non_number_string_relation_operator(node), &[left_type, right_type]);
        }
    }

    create_binary_from_operator(state, prereqs, left, left_type, operator_kind, right, right_type)
}
