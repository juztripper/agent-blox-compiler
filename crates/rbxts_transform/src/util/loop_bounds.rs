//! rbxts-rs: what a `for` loop needs to know about its start and its bound to be `for i = start, bound do` in Luau, which
//! reads them once, before the first round.

use tsrs_ast::{Kind, ModifierFlags, Node, NodeFlags, SymbolFlags};
use tsrs_checker::TypeFlags;
use tsrs_core::P;

use crate::classes::transform_state::TransformState;
use crate::util::evaluation::bindings::{execution_scope, get_binding_usage};
use crate::util::evaluation::builtins::PURE_MATH;
use crate::util::get_constant_integer::get_constant_integer;
use crate::util::traversal::{references_in, skip_downwards, source_file_of};
use crate::util::types::{get_first_defined_symbol, is_in_rbxts_types};

/// A number by its type. `<` compares strings too, and Luau's loop doesn't.
pub fn is_number(state: &mut TransformState<'_>, expression: P<Node>) -> bool {
    state.get_type(expression).flags().intersects(TypeFlags::NumberLike)
}

/// `math.max(…)` and the like: the library and the function.
fn library_call(state: &mut TransformState<'_>, expression: P<Node>) -> Option<(&'static str, &'static str)> {
    let callee = expression.expression().map(skip_downwards)?;
    if callee.kind() != Kind::PropertyAccessExpression || expression.question_dot_token().is_some() {
        return None;
    }
    let access = callee.as_property_access_expression();
    let library = access.expression;
    if library.kind() != Kind::Identifier || !matches!(library.text(), "math" | "buffer") {
        return None;
    }
    // the global, and not a variable of that name (`buffer` is a type, too)
    let symbol = state.checker.get_symbol_at_location_exported(library)?;
    let declarations = symbol.declarations();
    (!declarations.is_empty() && declarations.iter().all(|&declaration| is_in_rbxts_types(state, declaration)))
        .then(|| (library.text(), access.name.text()))
}

/// A variable that has one value for the whole of `the_loop`: a constant, or one that neither the loop nor another
/// function writes to.
fn is_steady_variable(state: &mut TransformState<'_>, id: P<Node>, the_loop: P<Node>) -> bool {
    let Some(symbol) = state.checker.get_symbol_at_location_exported(id) else { return false };
    if symbol.flags().intersects(SymbolFlags::Alias) {
        // an import is a constant here, unless its module changes the variable (`live_imports`)
        let original = state.checker.skip_alias(symbol);
        return original.flags().intersects(SymbolFlags::Variable) && !state.live_imports.contains_key(&symbol);
    }
    let Some(declaration) = symbol.value_declaration() else { return false };
    if !matches!(declaration.kind(), Kind::VariableDeclaration | Kind::BindingElement | Kind::Parameter)
        || source_file_of(declaration) != source_file_of(id)
    {
        return false;
    }
    if tsrs_ast::get_combined_node_flags(declaration).intersects(NodeFlags::Const) {
        return true;
    }
    !tsrs_ast::get_combined_modifier_flags(declaration).intersects(ModifierFlags::Export | ModifierFlags::Ambient)
        && execution_scope(declaration) == execution_scope(the_loop)
        && !get_binding_usage(state, source_file_of(id)).written_by_closure.contains(&symbol)
        && !references_in(state, symbol, the_loop).into_iter().any(tsrs_ast::is_write_access)
}

/// The expression has the same value in each round, and reading it does nothing else: literals, arithmetic, variables
/// that don't change meanwhile, `buffer.len` and the functions of `math`.
pub fn is_steady(state: &mut TransformState<'_>, expression: P<Node>, the_loop: P<Node>) -> bool {
    let expression = skip_downwards(expression);
    match expression.kind() {
        Kind::NumericLiteral => true,
        Kind::PrefixUnaryExpression => {
            let unary = expression.as_prefix_unary_expression();
            unary.operator == Kind::MinusToken
                && is_number(state, unary.operand)
                && is_steady(state, unary.operand, the_loop)
        }
        Kind::BinaryExpression => {
            let binary = expression.as_binary_expression();
            matches!(
                binary.operator_token.kind(),
                Kind::PlusToken | Kind::MinusToken | Kind::AsteriskToken | Kind::SlashToken | Kind::PercentToken
            ) && [binary.left, binary.right()]
                .into_iter()
                .all(|operand| is_number(state, operand) && is_steady(state, operand, the_loop))
        }
        Kind::Identifier => is_steady_variable(state, expression, the_loop),
        Kind::CallExpression => {
            let is_pure = match library_call(state, expression) {
                Some(("math", name)) => PURE_MATH.contains(&name) && !matches!(name, "frexp" | "modf"),
                Some(("buffer", name)) => name == "len",
                _ => false,
            };
            is_pure && expression.arguments().iter().all(|&argument| is_steady(state, argument, the_loop))
        }
        _ => false,
    }
}

/// The expression is a whole number, whatever the variables hold (or infinite, or NaN, where a loop has no rounds or no
/// end either way).
pub fn is_whole(state: &mut TransformState<'_>, expression: P<Node>) -> bool {
    let expression = skip_downwards(expression);
    if get_constant_integer(state, expression, false).is_some() {
        return true;
    }
    match expression.kind() {
        Kind::PrefixUnaryExpression => {
            let unary = expression.as_prefix_unary_expression();
            unary.operator == Kind::MinusToken && is_whole(state, unary.operand)
        }
        Kind::BinaryExpression => {
            let binary = expression.as_binary_expression();
            matches!(binary.operator_token.kind(), Kind::PlusToken | Kind::MinusToken | Kind::AsteriskToken)
                && is_whole(state, binary.left)
                && is_whole(state, binary.right())
        }
        Kind::Identifier => is_whole_variable(state, expression),
        Kind::CallExpression => match library_call(state, expression) {
            Some(("math", name)) => matches!(name, "floor" | "ceil" | "round" | "sign"),
            Some(("buffer", name)) => name == "len",
            Some(_) => false,
            None => {
                let Some(callee) = expression.expression().map(skip_downwards) else { return false };
                let t = state.get_type(callee);
                get_first_defined_symbol(state, t)
                    .and_then(|symbol| state.macro_manager.get_property_call_macro(state.checker, symbol))
                    .is_some_and(|method| method.name.ends_with(".size"))
            }
        },
        _ => false,
    }
}

/// `const count = list.size()`, or the variable of a `for` loop that counts in whole steps.
fn is_whole_variable(state: &mut TransformState<'_>, id: P<Node>) -> bool {
    let Some(symbol) = state.checker.get_symbol_at_location_exported(id) else { return false };
    let Some(declaration) = symbol.value_declaration() else { return false };
    if declaration.kind() != Kind::VariableDeclaration || source_file_of(declaration) != source_file_of(id) {
        return false;
    }
    let Some(value) = declaration.as_variable_declaration().initializer() else { return false };
    // (a variable that reads itself is an error)
    if value.end().source_offset() >= id.pos().source_offset() {
        return false;
    }
    if !tsrs_ast::get_combined_node_flags(declaration).intersects(NodeFlags::Const) {
        let list = declaration.parent().expect("a declaration is in a list");
        let Some(the_loop) = list.parent().filter(|parent| parent.kind() == Kind::ForStatement) else { return false };
        let writes: Vec<P<Node>> = references_in(state, symbol, the_loop)
            .into_iter()
            .filter(|&reference| reference.parent() != Some(declaration) && tsrs_ast::is_write_access(reference))
            .collect();
        let is_whole_step = |write: P<Node>| {
            let Some(change) = write.parent() else { return false };
            match change.kind() {
                Kind::PostfixUnaryExpression | Kind::PrefixUnaryExpression => true,
                Kind::BinaryExpression => {
                    let binary = change.as_binary_expression();
                    matches!(binary.operator_token.kind(), Kind::PlusEqualsToken | Kind::MinusEqualsToken)
                        && get_constant_integer(state, binary.right(), false).is_some()
                }
                _ => false,
            }
        };
        if !writes.into_iter().all(is_whole_step) {
            return false;
        }
    }
    is_whole(state, value)
}
