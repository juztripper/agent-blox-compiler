//! `nodes/statements/transformReturnStatement.ts`

use rbxts_luau::{Expr, ReturnStatement, Stmt, create, globals};
use tsrs_ast::{Kind, Node};
use tsrs_core::P;

use crate::classes::macro_manager::symbol_names;
use crate::classes::prereqs::Prereqs;
use crate::classes::transform_state::{TransformState, TryUse};
use crate::nodes::expressions::transform_expression::transform_expression;
use crate::util::ensure_transform_order::ensure_transform_order;
use crate::util::is_blocked_by_try_statement::is_return_blocked_by_try_statement;
use crate::util::traversal::skip_downwards;
use crate::util::types::{get_first_defined_symbol, is_lua_tuple_type, is_possibly_undefined};
use crate::util::validate_lua_tuple::{get_declaration_signature, validate_tuple_assignment};

fn is_tuple_macro(state: &mut TransformState<'_>, expression: P<Node>) -> bool {
    let callee_type = state.get_type(expression.expression().expect("a call has a callee"));
    let symbol = get_first_defined_symbol(state, callee_type);
    symbol.is_some() && symbol == Some(state.macro_manager.get_symbol_or_throw(symbol_names::TUPLE))
}

/// `createReturn`: `return expressions`, or the payload that `TS.try` unpacks.
fn create_return(state: &mut TransformState<'_>, node: P<Node>, expressions: Vec<Expr>) -> Stmt {
    // rbxts-rs: roblox-ts starts at `node`, which can be a function that is returned
    let parent = node.parent().expect("a returned value has a parent");
    if !is_return_blocked_by_try_statement(parent) {
        return Stmt::Return(ReturnStatement { expressions });
    }
    // preserve the exact count through the private try payload, including trailing nils
    state.mark_try_uses(TryUse::Return);
    let try_return = state.ts(node, "TRY_RETURN");
    Stmt::Return(ReturnStatement { expressions: vec![try_return, create::call(globals::table::pack(), expressions)] })
}

/// `transformReturnStatementInner`: `return expression`, with `LuaTuple` values spread.
pub fn transform_return_statement_inner(state: &mut TransformState<'_>, return_exp: P<Node>) -> Vec<Stmt> {
    let mut prereqs = Prereqs::new();

    let inner = skip_downwards(return_exp);
    let value = if inner.kind() == Kind::CallExpression && is_tuple_macro(state, inner) {
        let arguments = inner.arguments();
        let mut args = ensure_transform_order(state, &mut prereqs, arguments);
        // the last argument must still supply one nil when a call returns nothing
        if let (Some(arg), Some(&argument)) = (args.last_mut(), arguments.last())
            && arg.is_call()
            && argument.kind() != Kind::SpreadElement
        {
            let argument_type = state.get_type(argument);
            if is_possibly_undefined(state, argument_type) {
                *arg = create::paren(std::mem::replace(arg, Expr::None));
            }
        }
        create::array(args)
    } else {
        transform_expression(state, &mut prereqs, inner)
    };

    // the function's own signature decides how many values it returns
    let function = tsrs_ast::get_containing_function(return_exp).expect("a return is in a function");
    let signature = get_declaration_signature(state, function);
    let return_type = state.checker.get_return_type_of_signature_exported(signature);
    let returned = state.get_type(return_exp);
    validate_tuple_assignment(state, inner, returned, return_type);
    let expressions = match value {
        value if !is_lua_tuple_type(state, return_type) => vec![value],
        Expr::Array(members) => members,
        value => vec![create::call(globals::unpack(), vec![value])],
    };

    let mut result = prereqs.statements;
    let statement = create_return(state, return_exp, expressions);
    result.push(statement);
    result
}

/// `transformReturnStatement`
pub fn transform_return_statement(state: &mut TransformState<'_>, node: P<Node>) -> Vec<Stmt> {
    match node.expression() {
        None => vec![create_return(state, node, vec![Expr::Nil])],
        Some(expression) => transform_return_statement_inner(state, expression),
    }
}
