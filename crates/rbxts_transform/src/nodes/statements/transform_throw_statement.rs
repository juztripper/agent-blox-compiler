//! `nodes/statements/transformThrowStatement.ts`

use rbxts_luau::{Stmt, create, globals};
use tsrs_ast::{Kind, Node};
use tsrs_core::P;

use crate::classes::prereqs::Prereqs;
use crate::classes::transform_state::TransformState;
use crate::nodes::expressions::transform_expression::transform_expression;
use crate::util::traversal::skip_downwards;
use crate::util::types::{is_number_type, is_possibly_type};

/// The variable of a `catch` that nothing writes to: throwing it throws the caught value again.
fn is_caught_value(state: &mut TransformState<'_>, expression: P<Node>) -> bool {
    if expression.kind() != Kind::Identifier {
        return false;
    }
    let Some(symbol) = state.checker.get_symbol_at_location_exported(expression) else { return false };
    let is_catch_variable =
        symbol.value_declaration().and_then(|d| d.parent()).is_some_and(|p| p.kind() == Kind::CatchClause);
    let file = state.source_file;
    is_catch_variable
        && !state.checker.get_references_to_symbol_in_file(file, symbol).into_iter().any(tsrs_ast::is_write_access)
}

/// `transformThrowStatement`: `error(value)`.
///
/// rbxts-rs: `error` writes its position before a string or a number, which then is another value for the `catch`. For
/// a string made here that is worth it, because it says where. A number has to stay one, and a caught value, or one of
/// type `unknown` or `any`, was made elsewhere and has its position already: `error(value, 0)`.
pub fn transform_throw_statement(state: &mut TransformState<'_>, node: P<Node>) -> Vec<Stmt> {
    let mut prereqs = Prereqs::new();
    let expression = node.as_throw_statement().expression();
    let mut args = vec![transform_expression(state, &mut prereqs, expression)];
    let t = state.get_type(expression);
    if is_possibly_type(state, t, &[&is_number_type]) || is_caught_value(state, skip_downwards(expression)) {
        args.push(create::number(0.0));
    }

    let mut statements = prereqs.statements;
    statements.push(create::call_statement(create::call(globals::error(), args)));
    statements
}
