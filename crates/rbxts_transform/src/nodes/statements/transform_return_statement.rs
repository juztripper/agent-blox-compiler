//! `nodes/statements/transformReturnStatement.ts`

use rbxts_luau::{BinaryOperator, ElseBody, Expr, ReturnStatement, Stmt, create, globals};
use tsrs_ast::{Kind, Node};
use tsrs_checker::TypeFlags;
use tsrs_core::P;

use crate::classes::macro_manager::symbol_names;
use crate::classes::prereqs::Prereqs;
use crate::classes::transform_state::{TransformState, TryUse};
use crate::nodes::expressions::transform_expression::transform_expression;
use crate::util::ensure_transform_order::ensure_transform_order;
use crate::util::generator_loops::close_loops_around;
use crate::util::is_blocked_by_try_statement::try_around_return;
use crate::util::traversal::skip_downwards;
use crate::util::types::{get_first_defined_symbol, is_lua_tuple_type, is_possibly_undefined};
use crate::util::validate_lua_tuple::{get_declaration_signature, validate_tuple_assignment};

fn is_tuple_macro(state: &mut TransformState<'_>, expression: P<Node>) -> bool {
    let callee_type = state.get_type(expression.expression().expect("a call has a callee"));
    let symbol = get_first_defined_symbol(state, callee_type);
    symbol.is_some() && symbol == Some(state.macro_manager.get_symbol_or_throw(symbol_names::TUPLE))
}

/// Whether the function around `node` returns a `LuaTuple`, which can be any number of values.
pub fn returns_lua_tuple(state: &mut TransformState<'_>, node: P<Node>) -> bool {
    let function = tsrs_ast::get_containing_function(node).expect("a return is in a function");
    let signature = get_declaration_signature(state, function);
    let return_type = state.checker.get_return_type_of_signature_exported(signature);
    is_lua_tuple_type(state, return_type)
}

/// `createReturn`: `return expressions`, or what a block of a try statement gives to have them returned: the kind of
/// exit, and the value.
fn create_return(state: &mut TransformState<'_>, node: P<Node>, expressions: Vec<Expr>) -> Stmt {
    // rbxts-rs: roblox-ts starts at `node`, which can be a function that is returned
    let parent = node.parent().expect("a returned value has a parent");
    let expressions = close_loops_around(state, parent, expressions);
    let Some(around) = try_around_return(parent) else { return Stmt::Return(ReturnStatement { expressions }) };
    state.mark_try_uses(TryUse::Return);
    // rbxts-rs: roblox-ts packs a single value too
    let value = if returns_lua_tuple(state, node) {
        // preserve the exact count through the private try payload, including trailing nils
        create::call(globals::table::pack(), expressions)
    } else {
        let [value] = <[Expr; 1]>::try_from(expressions).expect("only a LuaTuple is more than one value");
        value
    };
    let expressions =
        if state.untagged_tries.contains(&around) { vec![value] } else { vec![state.ts(node, "TRY_RETURN"), value] };
    Stmt::Return(ReturnStatement { expressions })
}

/// rbxts-rs: what a value returned as a `LuaTuple` can be when the code runs, as far as its types tell.
#[derive(Clone, Copy, PartialEq, Eq)]
enum Returned {
    /// The table of a stored tuple.
    Table,
    /// That table or `undefined`.
    Maybe,
    /// The call of a function that never returns.
    Never,
}

impl Returned {
    /// One value or the other.
    fn or(self, other: Returned) -> Returned {
        match (self, other) {
            (a, b) if a == b => a,
            (Returned::Never, known) | (known, Returned::Never) => known,
            _ => Returned::Maybe,
        }
    }
}

/// rbxts-rs: TypeScript only lets `undefined` be returned as a `LuaTuple` with an assertion. `x!` and `x as LuaTuple<T>`
/// say that there is a tuple. `x as never` and `x as any` say nothing, so the type below them counts. A type of only
/// `undefined`, `void` or `never` proves nothing: the variable can be assigned in a closure, which narrowing doesn't
/// see, and a function that returns a table is a `() => void` too.
fn classify_returned(state: &mut TransformState<'_>, expression: P<Node>) -> Returned {
    let inner = skip_downwards(expression);
    if inner.kind() == Kind::ConditionalExpression {
        let conditional = inner.as_conditional_expression();
        let when_true = classify_returned(state, conditional.when_true);
        return when_true.or(classify_returned(state, conditional.when_false));
    }
    if inner.kind() == Kind::BinaryExpression {
        let binary = inner.as_binary_expression();
        match binary.operator_token.kind() {
            Kind::CommaToken => return classify_returned(state, binary.right()),
            // the right side is what `undefined` on the left becomes
            Kind::QuestionQuestionToken | Kind::BarBarToken => {
                return Returned::Table.or(classify_returned(state, binary.right()));
            }
            _ => {}
        }
    }

    // `state.get_type` is the type that the assertions give it
    let t = state.checker.get_type_at_location(inner);
    if t.flags().intersects(TypeFlags::Undefined | TypeFlags::Void | TypeFlags::Null) {
        return Returned::Maybe;
    }
    if t.flags().intersects(TypeFlags::Never) {
        return if inner.kind() == Kind::CallExpression { Returned::Never } else { Returned::Maybe };
    }
    let stated = state.get_type(expression);
    if !is_lua_tuple_type(state, stated) && is_possibly_undefined(state, t) { Returned::Maybe } else { Returned::Table }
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
        // rbxts-rs: roblox-ts unpacks `undefined` too, which throws
        Expr::Nil => vec![Expr::Nil],
        value => match classify_returned(state, return_exp) {
            Returned::Table => vec![create::call(globals::unpack(), vec![value])],
            Returned::Maybe | Returned::Never => {
                let value = prereqs.push_to_var_if_non_id(value, "value");
                let nothing = create_return(state, return_exp, vec![Expr::Nil]);
                prereqs.push(create::if_stmt(
                    create::binary(value.clone(), BinaryOperator::Eq, Expr::Nil),
                    vec![nothing],
                    ElseBody::default(),
                ));
                vec![create::call(globals::unpack(), vec![value])]
            }
        },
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
