//! `util/createTruthinessChecks.ts`: JavaScript truthiness in Luau, where `0`, `NaN` and `""` are truthy.

use rbxts_luau::{BinaryOperator, Expr, UnaryOperator, create};
use tsrs_ast::Node;
use tsrs_checker::Type;
use tsrs_core::P;

use crate::classes::prereqs::Prereqs;
use crate::classes::transform_state::TransformState;
use crate::shared::diagnostics::warnings;
use crate::util::expression_chain::binary_expression_chain;
use crate::util::types::{is_empty_string_type, is_nan_type, is_number_literal_type, is_possibly_type};

/// `willCreateTruthinessChecks`
pub fn will_create_truthiness_checks(state: &mut TransformState<'_>, t: P<Type>) -> bool {
    is_possibly_type(state, t, &[&is_number_literal_type(0.0)])
        || is_possibly_type(state, t, &[&is_nan_type])
        || is_possibly_type(state, t, &[&is_empty_string_type])
}

/// rbxts-rs: the value of the expression can't be `nil`, whatever its type leaves out (an index past the end, a cast).
fn is_never_nil(exp: &Expr) -> bool {
    match exp {
        Expr::Number(_) | Expr::String(_) | Expr::InterpolatedString(_) | Expr::Unary(_) => true,
        Expr::Binary(binary) => !matches!(binary.operator, BinaryOperator::And | BinaryOperator::Or),
        Expr::Parenthesized(node) => is_never_nil(&node.expression),
        Expr::Call(_) => is_bit32_call(exp),
        _ => false,
    }
}

/// rbxts-rs: the value of the expression is a number and can't be NaN: a length, a bitwise result or a literal, and
/// sums of them.
fn is_never_nan(exp: &Expr) -> bool {
    match exp {
        Expr::Number(_) => true,
        Expr::Unary(unary) => unary.operator == UnaryOperator::Len,
        Expr::Binary(binary) => {
            matches!(binary.operator, BinaryOperator::Add | BinaryOperator::Sub)
                && is_never_nan(&binary.left)
                && is_never_nan(&binary.right)
        }
        Expr::Parenthesized(node) => is_never_nan(&node.expression),
        _ => is_bit32_call(exp),
    }
}

/// `bit32.band(…)`: no variable of a program is called `bit32` in the output.
fn is_bit32_call(exp: &Expr) -> bool {
    matches!(exp, Expr::Call(call) if matches!(&call.expression, Expr::PropertyAccess(access)
        if matches!(&access.expression, Expr::Identifier(library) if library.name == "bit32")))
}

/// Which checks a value needs next to Luau's own `if value`.
#[derive(Clone, Copy)]
struct Checks {
    zero: bool,
    nan: bool,
    empty_string: bool,
    /// The value itself: not where the other checks are enough.
    value: bool,
}

fn checks_of(state: &mut TransformState<'_>, t: P<Type>, exp: &Expr) -> Checks {
    let zero = is_possibly_type(state, t, &[&is_number_literal_type(0.0)]);
    let nan = zero || is_possibly_type(state, t, &[&is_nan_type]);
    let empty_string = is_possibly_type(state, t, &[&is_empty_string_type]);
    Checks {
        zero,
        // workaround for https://github.com/microsoft/TypeScript/issues/32778: a type with `0` has NaN too
        nan: nan && !is_never_nan(exp),
        empty_string,
        // rbxts-rs: `nil ~= 0` holds, so the value has to be asked for too, unless it can't be `nil`
        value: !(zero || empty_string) || !is_never_nil(exp),
    }
}

/// rbxts-rs: whether [`create_truthiness_checks`] reads the value more than once, for which it needs a variable.
pub fn needs_variable_for_checks(state: &mut TransformState<'_>, exp: &Expr, node: P<Node>) -> bool {
    let t = state.get_type(node);
    let checks = checks_of(state, t, exp);
    let reads = usize::from(checks.zero)
        + 2 * usize::from(checks.nan)
        + usize::from(checks.empty_string)
        + usize::from(checks.value);
    reads > 1 && !exp.is_simple()
}

/// rbxts-rs: [`create_truthiness_checks`] of a value that is used besides them, with what to read it from.
pub fn create_checks_and_value(
    state: &mut TransformState<'_>,
    prereqs: &mut Prereqs,
    exp: Expr,
    node: P<Node>,
    name: &str,
) -> (Expr, Expr) {
    let t = state.get_type(node);
    let checks = checks_of(state, t, &exp);
    let value = prereqs.push_to_var_if_complex(exp, name);
    (build_checks(state, checks, value.clone(), node), value)
}

/// `createTruthinessChecks`: `exp ~= 0 and exp == exp and exp ~= "" and exp` as the type requires.
pub fn create_truthiness_checks(
    state: &mut TransformState<'_>,
    prereqs: &mut Prereqs,
    mut exp: Expr,
    node: P<Node>,
) -> Expr {
    let t = state.get_type(node);
    let checks = checks_of(state, t, &exp);
    if needs_variable_for_checks(state, &exp, node) {
        exp = prereqs.push_to_var(exp, "value");
    }

    build_checks(state, checks, exp, node)
}

fn build_checks(state: &mut TransformState<'_>, checks: Checks, exp: Expr, node: P<Node>) -> Expr {
    let mut conditions = Vec::new();
    let mut check_strs = Vec::new();
    if checks.zero {
        conditions.push(create::binary(exp.clone(), BinaryOperator::Ne, create::number(0.0)));
        check_strs.push("0");
    }
    if checks.nan {
        conditions.push(create::binary(exp.clone(), BinaryOperator::Eq, exp.clone()));
        check_strs.push("NaN");
    }
    if checks.empty_string {
        conditions.push(create::binary(exp.clone(), BinaryOperator::Ne, create::string("")));
        check_strs.push("\"\"");
    }
    if checks.value {
        conditions.push(exp);
    }

    if state.services.data.options.log_truthy_changes && !check_strs.is_empty() {
        state.add_diagnostic(warnings::truthy_change(&check_strs.join(", "), node));
    }

    binary_expression_chain(conditions, BinaryOperator::And)
}
