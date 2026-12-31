//! `util/createSpreadLoop.ts`: the statements that append every value of an iterable to an array being built (array
//! spread and call-argument spread).

use rbxts_luau::{AnyIdentifier, AssignmentOperator, BinaryOperator, Expr, Stmt, create, globals};
use tsrs_ast::Node;
use tsrs_checker::{Type, TypeFlags};
use tsrs_core::P;

use crate::classes::prereqs::{Prereqs, temp_id};
use crate::classes::transform_state::TransformState;
use crate::shared::diagnostics::errors;
use crate::util::break_if::break_if;
use crate::util::convert_to_indexable_expression::convert_to_indexable_expression;
use crate::util::types::{
    is_definitely_type, is_generator_type, is_iterable_function_lua_tuple_type, is_iterable_function_type,
    is_iterable_type, is_map_type, is_set_type, is_shared_table_type, is_string_type,
};

/// `table.move(list, 1, length, position, target)`: puts the values of `list` into `target`, which it returns.
pub fn move_values(list: Expr, length: Expr, position: Expr, target: Expr) -> Expr {
    create::call(globals::table::r#move(), vec![list, create::number(1.0), length, position, target])
}

/// Reports that a value of type `t` cannot be iterated.
pub fn add_unsupported_iteration_diagnostic(state: &mut TransformState<'_>, node: P<Node>, t: P<Type>) {
    let diagnostic = if is_definitely_type(state, t, &[&is_iterable_type]) {
        errors::no_iterable_iteration(node)
    } else if t.flags().intersects(TypeFlags::Union) {
        errors::no_macro_union(node)
    } else {
        errors::no_unsupported_iteration(node)
    };
    state.add_type_diagnostic(diagnostic, &[t]);
}

/// `length += 1; array[length] = value`
fn append(array_id: &Expr, length_id: &Expr, value: Expr) -> Vec<Stmt> {
    vec![
        create::assignment(length_id.clone(), AssignmentOperator::Add, create::number(1.0)),
        create::assignment(
            create::computed_index(array_id.clone(), length_id.clone()),
            AssignmentOperator::Assign,
            value,
        ),
    ]
}

/// `createSpreadLoop`: the loop that appends the values of `expression` (compiled from `node`, not an array) to
/// `array_id`, whose length `length_id` is.
pub fn create_spread_loop(
    state: &mut TransformState<'_>,
    prereqs: &mut Prereqs,
    node: P<Node>,
    expression: Expr,
    array_id: &Expr,
    length_id: &Expr,
) -> Vec<Stmt> {
    let t = state.get_type(node);
    let single_value = |name: &str, expression: Expr| {
        let value = temp_id(name);
        let statements = append(array_id, length_id, value.clone().into());
        vec![create::for_in(vec![AnyIdentifier::Temporary(value)], expression, statements)]
    };

    if is_definitely_type(state, t, &[&is_string_type]) {
        let characters = create::call(globals::string::gmatch(), vec![expression, globals::utf8::charpattern()]);
        single_value("char", characters)
    } else if is_definitely_type(state, t, &[&is_set_type]) {
        single_value("v", expression)
    } else if is_definitely_type(state, t, &[&is_map_type]) || is_definitely_type(state, t, &[&is_shared_table_type]) {
        let key = temp_id("k");
        let value = temp_id("v");
        let pair = create::array(vec![key.clone().into(), value.clone().into()]);
        let ids = vec![AnyIdentifier::Temporary(key), AnyIdentifier::Temporary(value)];
        vec![create::for_in(ids, expression, append(array_id, length_id, pair))]
    } else if is_definitely_type(state, t, &[&is_iterable_function_lua_tuple_type]) {
        let iterator = prereqs.push_to_var(expression, "iterFunc");
        let mut body = Prereqs::new();
        let results = body.push_to_var(create::array(vec![create::call(iterator, Vec::new())]), "results");
        // only the first return determines whether the iterator is done
        let first = create::computed_index(results.clone(), create::number(1.0));
        body.push(break_if(create::binary(first, BinaryOperator::Eq, Expr::Nil)));
        body.push_list(append(array_id, length_id, results));
        vec![create::while_stmt(create::bool(true), body.statements)]
    } else if is_definitely_type(state, t, &[&is_iterable_function_type]) {
        single_value("result", expression)
    } else if is_definitely_type(state, t, &[&is_generator_type]) {
        let result = temp_id("result");
        let mut body = vec![break_if(create::property(result.clone().into(), "done"))];
        body.extend(append(array_id, length_id, create::property(result.clone().into(), "value")));
        let next = create::property(convert_to_indexable_expression(expression), "next");
        vec![create::for_in(vec![AnyIdentifier::Temporary(result)], next, body)]
    } else {
        add_unsupported_iteration_diagnostic(state, node, t);
        Vec::new()
    }
}
