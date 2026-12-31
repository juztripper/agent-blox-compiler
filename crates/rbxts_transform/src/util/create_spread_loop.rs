//! `util/createSpreadLoop.ts`: the statements that append every value of an iterable to an array being built (array
//! spread and call-argument spread), or do something else with each (`yield*`).

use rbxts_luau::{AnyIdentifier, AssignmentOperator, BinaryOperator, Expr, Stmt, UnaryOperator, create, globals};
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
use crate::util::value_to_id_str::value_to_id_str;

/// `addArray`: `table.move` the values of `expression` to `array_id`, after its `length_id` values and the
/// `pending_elements` that `length_id` does not count yet.
pub fn add_array(
    prereqs: &mut Prereqs,
    expression: Expr,
    array_id: &Expr,
    length_id: &Expr,
    pending_elements: u32,
    should_update_length_id: bool,
) {
    let input_array = prereqs.push_to_var_if_non_id(expression, "array");
    let mut input_length = create::unary(UnaryOperator::Len, input_array.clone());
    if should_update_length_id {
        input_length = prereqs.push_to_var(input_length, &(value_to_id_str(&input_array) + "Length"));
    }

    let destination =
        create::binary(length_id.clone(), BinaryOperator::Add, create::number(f64::from(pending_elements + 1)));
    prereqs.push(create::call_statement(create::call(
        globals::table::r#move(),
        vec![input_array, create::number(1.0), input_length.clone(), destination, array_id.clone()],
    )));

    if should_update_length_id {
        prereqs.push(create::assignment(length_id.clone(), AssignmentOperator::Add, input_length));
    }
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
    state.add_diagnostic(diagnostic);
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
    create_value_loop(state, prereqs, node, expression, |value| append(array_id, length_id, value))
}

/// The loop that runs what `body` makes for each value of `expression` (compiled from `node`, not an array).
pub fn create_value_loop(
    state: &mut TransformState<'_>,
    prereqs: &mut Prereqs,
    node: P<Node>,
    expression: Expr,
    body: impl Fn(Expr) -> Vec<Stmt>,
) -> Vec<Stmt> {
    let t = state.get_type(node);
    let single_value = |name: &str, expression: Expr| {
        let value = temp_id(name);
        let statements = body(value.clone().into());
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
        vec![create::for_in(ids, expression, body(pair))]
    } else if is_definitely_type(state, t, &[&is_iterable_function_lua_tuple_type]) {
        let iterator = prereqs.push_to_var(expression, "iterFunc");
        let mut statements = Prereqs::new();
        let results = statements.push_to_var(create::array(vec![create::call(iterator, Vec::new())]), "results");
        // only the first return determines whether the iterator is done
        let first = create::computed_index(results.clone(), create::number(1.0));
        statements.push(break_if(create::binary(first, BinaryOperator::Eq, Expr::Nil)));
        statements.push_list(body(results));
        vec![create::while_stmt(create::bool(true), statements.statements)]
    } else if is_definitely_type(state, t, &[&is_iterable_function_type]) {
        single_value("result", expression)
    } else if is_definitely_type(state, t, &[&is_generator_type]) {
        // rbxts-rs: not `for _result in iterator.next do`, whose iterator can't wait (`transform_generator_loop`)
        let next = prereqs.push_to_var(create::property(convert_to_indexable_expression(expression), "next"), "next");
        let mut statements = Prereqs::new();
        let result = statements.push_to_var(create::call(next, Vec::new()), "result");
        statements.push(break_if(create::property(result.clone(), "done")));
        statements.push_list(body(create::property(result, "value")));
        vec![create::while_stmt(create::bool(true), statements.statements)]
    } else {
        add_unsupported_iteration_diagnostic(state, node, t);
        Vec::new()
    }
}
