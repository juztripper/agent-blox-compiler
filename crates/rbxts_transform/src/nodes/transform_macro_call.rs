//! `nodes/transformMacroCall.ts`: a call or property call that a macro expands, with its operands planned.

use rbxts_luau::{Expr, Stmt, create};
use tsrs_ast::{Kind, Node};
use tsrs_core::P;

use crate::classes::prereqs::{Prereqs, temp_id};
use crate::classes::transform_state::TransformState;
use crate::macros::property_call_macros::{list_macro, wrap_comments};
use crate::macros::types::{CallMacro, Macro, PropertyCallMacro};
use crate::macros::{callbacks, counting, growing_lists};
use crate::nodes::expressions::transform_array_literal_expression::build_array;
use crate::nodes::expressions::transform_expression::transform_expression;
use crate::shared::diagnostics::errors;
use crate::util::evaluation::plan::{EvaluationOperand, plan_evaluation};
use crate::util::types::{
    get_first_construct_symbol, get_first_defined_symbol, is_array_type, is_definitely_type, may_return_nothing,
};
use crate::util::value_to_id_str::value_to_id_str;
use crate::util::wrap_return_if_lua_tuple::wrap_macro_return_if_lua_tuple;

/// Which table the macro came from.
#[derive(Clone, Copy)]
pub enum MacroKind {
    /// A call macro (`typeIs(…)`).
    Call(Macro<CallMacro>),
    /// A property call macro (`array.push(…)`).
    PropertyCall(Macro<PropertyCallMacro>),
}

/// rbxts-rs: arguments with a spread as the list of their values: the spread list itself if it is the only one.
fn transform_listed_arguments(state: &mut TransformState<'_>, arguments: &[P<Node>]) -> EvaluationOperand {
    let mut prereqs = Prereqs::new();
    let only = match arguments {
        [spread] => spread.expression(),
        _ => None,
    };
    let only = only.filter(|&list| {
        let t = state.get_type(list);
        is_definitely_type(state, t, &[&is_array_type])
    });
    let expression = match only {
        Some(list) => transform_expression(state, &mut prereqs, list),
        None => build_array(state, &mut prereqs, arguments),
    };
    EvaluationOperand { expression, prereqs: prereqs.statements }
}

/// rbxts-rs: whether a macro expands the call or `new` expression, which can use its arguments in any way.
pub fn is_macro_call(state: &mut TransformState<'_>, node: P<Node>) -> bool {
    let callee = node.expression().expect("a call has a callee");
    if node.kind() == Kind::NewExpression {
        return get_first_construct_symbol(state, callee)
            .is_some_and(|symbol| state.macro_manager.get_constructor_macro(symbol).is_some());
    }
    if callee.kind() == Kind::SuperKeyword {
        return false;
    }
    let callee_type = state.get_type(callee);
    let t = state.checker.get_non_optional_type(callee_type);
    get_first_defined_symbol(state, t).is_some_and(|symbol| {
        state.macro_manager.get_call_macro(state.checker, symbol).is_some()
            || state.macro_manager.get_property_call_macro(state.checker, symbol).is_some()
    })
}

/// `transformMacroCall`
pub fn transform_macro_call(
    r#macro: MacroKind,
    state: &mut TransformState<'_>,
    prereqs: &mut Prereqs,
    node: P<Node>,
    expression: Expr,
    node_arguments: &[P<Node>],
) -> Expr {
    let (name, mut transform) = match r#macro {
        MacroKind::Call(m) => (m.name, m.transform),
        MacroKind::PropertyCall(m) => (m.name, m.transform),
    };
    if let Some(counted) = counting::count_filtered(name, &mut prereqs.statements, &expression) {
        return counted;
    }
    // rbxts-rs: `list.push(a, ...values)` moves the values of one list
    let mut listed = None;
    if node_arguments.iter().any(|argument| argument.kind() == Kind::SpreadElement)
        && let Some(list_macro) = list_macro(name)
    {
        transform = list_macro;
        listed = Some(transform_listed_arguments(state, node_arguments));
    }
    let node_arguments = if listed.is_some() { &[] } else { node_arguments };

    // rbxts-rs: an operand that transformed to nothing (an unsupported node, or an error such as `$tuple()` as an
    // argument) has already been reported and the file is not written. TypeScript expands the macro over the
    // shifted arguments anyway; here the expansion is skipped, so macros can rely on their operands.
    let mut missing_operand = expression.is_none();
    let mut operands = vec![EvaluationOperand { expression, prereqs: Vec::new() }];
    if let Some(list) = listed {
        missing_operand |= list.expression.is_none();
        operands.push(list);
    }
    let live_asked = state.plugin_file.live_asked;
    callbacks::note_unused_result(state, name, node_arguments);
    for &argument in node_arguments {
        let mut value_prereqs = Prereqs::new();
        let mut value = transform_expression(state, &mut value_prereqs, argument);
        if argument.kind() != Kind::SpreadElement {
            // scalar arguments must supply one nil even when an inlined call returns no values
            if value.is_call() && may_return_nothing(state, argument) {
                value = create::paren(value);
            }
            missing_operand |= value.is_none();
            operands.push(EvaluationOperand { expression: value, prereqs: value_prereqs.statements });
            continue;
        }
        let signature = state.checker.get_resolved_signature_exported(node);
        let last_parameter = signature.parameters().last().and_then(|p| p.value_declaration());
        if let Some(parameter) = last_parameter
            && parameter.kind() == Kind::Parameter
            && parameter.as_parameter_declaration().dot_dot_dot_token().is_some()
        {
            state.add_diagnostic(errors::no_var_args_macro_spread(argument));
            return Expr::None;
        }
        let spread_expression = argument.expression().expect("a spread has an expression");
        let t = state.get_type(spread_expression);
        assert!(t.is_tuple_type(), "a spread macro argument is a tuple");
        let count = t.target().expect("a tuple reference has a target").as_tuple_type().element_infos().len();
        let ids: Vec<_> = (0..count).map(|i| temp_id(format!("spread{i}"))).collect();
        if ids.is_empty() {
            // an empty spread may still have effects
            value_prereqs.push(create::local(temp_id(""), Some(value)));
            operands.push(EvaluationOperand { expression: Expr::None, prereqs: value_prereqs.statements });
        } else {
            value_prereqs.push(create::locals(ids.iter().cloned().map(Into::into).collect(), vec![value]));
            let mut first = Some(value_prereqs.statements);
            for id in ids {
                operands.push(EvaluationOperand {
                    expression: Expr::TemporaryIdentifier(id),
                    prereqs: first.take().unwrap_or_default(),
                });
            }
        }
    }

    if missing_operand {
        return Expr::None;
    }

    // rbxts-rs: a loop over a list that the callback may add to stops at what is new
    let grows = growing_lists::may_grow(state, name, node);
    if grows && !operands[0].expression.is_simple() {
        // (its length is asked for, too)
        let list = &mut operands[0].expression;
        let list_name = value_to_id_str(list);
        let list_name = if list_name.is_empty() { "list" } else { &list_name };
        *list = prereqs.push_to_var(std::mem::replace(list, Expr::None), list_name);
    }
    // rbxts-rs: a callback written here gets the arguments it takes, and a small one is written into the loop
    let count = operands.get(1).and_then(|callback| callbacks::argument_count(name, &callback.expression));
    let small = count
        .filter(|_| state.plugin_file.live_asked == live_asked && !callbacks::is_in_long_function(state, node))
        .and_then(|_| {
            callbacks::take_small(name, &mut operands[1].expression, callbacks::is_one_value(node_arguments[0]))
        });
    let start = prereqs.statements.len();
    let result = plan_evaluation(prereqs, operands, |expansion_prereqs, references| {
        let mut references = references.into_iter();
        let receiver = references.next().expect("the receiver operand");
        let args: Vec<Expr> = references.filter(|arg| !arg.is_none()).collect();
        let callback = match args.first() {
            Some(Expr::TemporaryIdentifier(callback)) => count.map(|count| (callback.id, count)),
            _ => None,
        };
        let result = match r#macro {
            MacroKind::Call(_) => transform(state, expansion_prereqs, node, receiver, args),
            MacroKind::PropertyCall(_) => {
                wrap_comments(name, transform, state, expansion_prereqs, node, receiver, args)
            }
        };
        if let Some((callback, count)) = callback {
            callbacks::drop_arguments(&mut expansion_prereqs.statements, callback, count);
        }
        if grows {
            let statements = &mut expansion_prereqs.statements;
            let position = statements.iter().position(|statement| matches!(statement, Stmt::For(_)));
            let position = position.expect("the method goes over its list");
            let Stmt::For(the_loop) = &mut statements[position] else { unreachable!() };
            let first_new = growing_lists::stop_at_new(the_loop);
            statements.insert(position, first_new);
        }
        result
    });
    if let Some(small) = small {
        small.write(&mut prereqs.statements, start, grows);
    }
    // `$tuple()` in the wrong place has its error; these intrinsics consume a single value without introducing a
    // generic call
    if result.is_none() || matches!(r#macro, MacroKind::Call(_)) && matches!(name, "identity" | "assert") {
        return result;
    }
    wrap_macro_return_if_lua_tuple(state, node, result)
}
