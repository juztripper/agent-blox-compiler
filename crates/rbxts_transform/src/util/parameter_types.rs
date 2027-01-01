//! rbxts-rs: types for the parameters of native functions that hold a `Vector3`. Luau's native code takes the operands of
//! `a + b` for numbers unless a type says otherwise, so that vectors go the slow way.
//!
//! The types are hints: native code checks each value before it relies on one, and goes on in the interpreter for another
//! value (`buildArgumentTypeChecks` and the tags in `IrTranslation.cpp` of Luau). But Luau's compiler reads them too, and
//! writes `0.5 * t` as `t * 0.5` for a number. Something that only TypeScript calls a number can tell these apart, so a
//! function keeps its types only if Luau makes the same code with and without them.

use rbxts_luau::{AnyIdentifier, AssignmentOperator, BinaryOperator, Expr, LateStrings, Stmt, UnaryOperator};
use rustc_hash::FxHashSet;
use std::ops::Range;
use tsrs_ast::{Kind, Node, SymbolFlags};
use tsrs_checker::{SignatureKind, Type, TypeFlags};
use tsrs_core::P;

use crate::classes::transform_state::TransformState;
use crate::plugins::luau_walk::{Visit, walk_statements};
use crate::util::types::{get_type_arguments, is_array_type, is_in_rbxts_types, is_map_type, is_possibly_undefined};

/// How many tables deep a type goes.
const MAX_DEPTH: usize = 6;

/// A type as Luau writes it.
struct LuauType {
    text: String,
    holds_vector: bool,
}

fn is_number(t: P<Type>) -> bool {
    if t.flags().intersects(TypeFlags::Union) {
        return t.types().iter().all(|&t| is_number(t));
    }
    t.flags().intersects(TypeFlags::Number | TypeFlags::NumberLiteral)
}

/// The type of a value that is there, if it is or holds a `Vector3`, or is a number. `names`: the names in the function,
/// for the fields that it may use. `around`: the types that hold it.
fn get_luau_type(
    state: &mut TransformState<'_>,
    t: P<Type>,
    names: &FxHashSet<&'static str>,
    around: &mut Vec<P<Type>>,
) -> Option<LuauType> {
    if is_number(t) {
        return Some(LuauType { text: "number".to_owned(), holds_vector: false });
    }
    if !t.flags().intersects(TypeFlags::Object) {
        return None;
    }
    let declaration = t.symbol().and_then(|symbol| symbol.declarations().first().copied());
    if declaration.is_some_and(|declaration| is_in_rbxts_types(state, declaration)) {
        // another type of Roblox is no table
        let is_vector = t.symbol().is_some_and(|symbol| symbol.name() == "Vector3");
        return is_vector.then(|| LuauType { text: "Vector3".to_owned(), holds_vector: true });
    }
    if around.len() == MAX_DEPTH || around.contains(&t) {
        return None;
    }
    around.push(t);
    let found = get_table_type(state, t, names, around);
    around.pop();
    found
}

/// [`get_luau_type`] of a list, a map or an object.
fn get_table_type(
    state: &mut TransformState<'_>,
    t: P<Type>,
    names: &FxHashSet<&'static str>,
    around: &mut Vec<P<Type>>,
) -> Option<LuauType> {
    let holds_vector = |held: &LuauType| held.holds_vector;
    if is_array_type(state, t) {
        let item = state.checker.get_number_index_type(t)?;
        let item = get_luau_type(state, item, names, around).filter(holds_vector)?;
        return Some(LuauType { text: format!("{{ {} }}", item.text), holds_vector: true });
    }
    if is_map_type(state, t) {
        let &[key, value] = get_type_arguments(state, t) else { return None };
        let value = get_luau_type(state, value, names, around).filter(holds_vector)?;
        let key = match key.flags() {
            _ if is_number(key) => "number",
            flags if flags.intersects(TypeFlags::String | TypeFlags::StringLiteral) => "string",
            _ => "any",
        };
        return Some(LuauType { text: format!("{{ [{key}]: {} }}", value.text), holds_vector: true });
    }
    if !state.checker.get_signatures_of_type_exported(t, SignatureKind::Call).is_empty() {
        return None;
    }
    let mut fields = Vec::new();
    let mut found = false;
    for &property in state.checker.get_properties_of_type_exported(t) {
        let name = property.name();
        if !names.contains(name) || !rbxts_luau::is_valid_identifier(name) {
            continue;
        }
        let field = if property.flags().intersects(SymbolFlags::Method) {
            None
        } else {
            let field = state.checker.get_type_of_symbol_exported(property);
            get_luau_type(state, field, names, around)
        };
        found |= field.as_ref().is_some_and(holds_vector);
        // (a field that is left out would be an error where Luau checks the types)
        fields.push(format!("{name}: {}", field.as_ref().map_or("any", |field| &field.text)));
    }
    found.then(|| LuauType { text: format!("{{ {} }}", fields.join(", ")), holds_vector: true })
}

/// The names that stand in a function.
fn names_in(function: P<Node>) -> FxHashSet<&'static str> {
    fn collect(node: P<Node>, names: &mut FxHashSet<&'static str>) {
        if node.kind() == Kind::Identifier {
            names.insert(node.text());
        }
        node.for_each_child(&mut |child| {
            collect(child, names);
            false
        });
    }
    let mut names = FxHashSet::default();
    collect(function, &mut names);
    names
}

/// Gives the parameters of a native function their types, if one of them holds a `Vector3`. `parameters`: what each is
/// declared as.
pub fn add_parameter_types(
    state: &mut TransformState<'_>,
    function: P<Node>,
    parameters: &mut [AnyIdentifier],
    declared: &[(usize, P<Node>)],
) {
    if !state.is_native_file && !state.native_functions.contains(&function) {
        return;
    }
    let names = names_in(function);
    let mut types = Vec::new();
    for &(index, parameter) in declared {
        let name = parameter.name().expect("a parameter has a name");
        let t = state.get_type(name);
        let declaration = parameter.as_parameter_declaration();
        let is_optional = declaration.initializer().is_some()
            || declaration.question_token().is_some()
            || is_possibly_undefined(state, t);
        let t = state.checker.get_non_nullable_type(t);
        if let Some(LuauType { text, holds_vector }) = get_luau_type(state, t, &names, &mut Vec::new()) {
            types.push((index, if is_optional { format!("{text}?") } else { text }, holds_vector));
        }
    }
    if types.iter().any(|&(_, _, holds_vector)| holds_vector) {
        state.has_parameter_types = true;
        for (index, text, _) in types {
            parameters[index].facts_mut().set_parameter_type(Some(text.into()));
        }
    }
}

/// Whether the statements calculate, or read a part of what may be a vector. Otherwise types are of no use.
fn calculates(statements: &mut [Stmt]) -> bool {
    use BinaryOperator as B;
    fn assigns(statements: &[Stmt]) -> bool {
        statements.iter().any(|statement| match statement {
            Stmt::Assignment(a) => !matches!(a.operator, AssignmentOperator::Assign | AssignmentOperator::Concat),
            Stmt::If(node) => {
                let mut node = &**node;
                loop {
                    if assigns(&node.statements) {
                        return true;
                    }
                    match &node.else_body {
                        rbxts_luau::ElseBody::If(next) => node = next,
                        rbxts_luau::ElseBody::Block(statements) => return assigns(statements),
                    }
                }
            }
            statement => statement.statements().is_some_and(|statements| assigns(statements)),
        })
    }
    if assigns(statements) {
        return true;
    }
    let mut found = false;
    walk_statements(statements, &mut |visit| {
        if let Visit::Expr(e) = visit {
            found |= match e {
                Expr::Binary(e) => {
                    matches!(e.operator, B::Add | B::Sub | B::Mul | B::Div | B::FloorDiv | B::Mod | B::Pow)
                }
                Expr::Unary(e) => e.operator == UnaryOperator::Neg,
                Expr::PropertyAccess(e) => matches!(&*e.name, "X" | "Y" | "Z"),
                _ => false,
            };
        }
    });
    found
}

fn has_types(names: &[AnyIdentifier]) -> bool {
    names.iter().any(|name| name.facts().parameter_type().is_some())
}

/// Takes the types from the functions with types for which `remove` is true, by their number.
fn remove_types(statements: &mut [Stmt], remove: &dyn Fn(usize, &mut [Stmt]) -> bool) -> usize {
    let (mut number, mut kept) = (0, 0);
    walk_statements(statements, &mut |visit| {
        let Visit::Body { names, statements, .. } = visit else { return };
        if !has_types(names) {
            return;
        }
        if remove(number, statements) {
            names.iter_mut().for_each(|name| name.facts_mut().set_parameter_type(None));
        } else {
            kept += 1;
        }
        number += 1;
    });
    kept
}

/// The code that Luau makes of the statements when only the functions with types in `range` keep them.
fn code_with(statements: &[Stmt], late: &LateStrings, range: &Range<usize>) -> Option<[Vec<Vec<u8>>; 2]> {
    let mut statements = statements.to_vec();
    remove_types(&mut statements, &|number, _| !range.contains(&number));
    rbxts_luau_check::code(&rbxts_luau::render(&statements, late)).ok()
}

/// Removes the types that are of no use, and those with which Luau makes other code.
pub fn check_parameter_types(state: &mut TransformState<'_>, statements: &mut [Stmt]) {
    if !state.has_parameter_types {
        return;
    }
    let count = remove_types(statements, &|_, body| !calculates(body));
    if count == 0 {
        return;
    }
    // (what these strings will be changes nothing here)
    let mut late = LateStrings::new();
    walk_statements(statements, &mut |visit| {
        if let Visit::Expr(Expr::LateString(string)) = visit {
            late.insert(string.key.clone(), "");
            late.insert_synthesized(string.key.clone(), "");
        }
    });
    let Some(plain) = code_with(statements, &late, &(0..0)) else {
        // Luau refuses the file, which is an error later
        remove_types(statements, &|_, _| true);
        return;
    };
    let is_same =
        |statements: &[Stmt], range: &Range<usize>| code_with(statements, &late, range).is_some_and(|c| c == plain);
    if is_same(statements, &(0..count)) {
        return;
    }
    let mut different = FxHashSet::default();
    let mut ranges: Vec<Range<usize>> = std::iter::once(0..count).collect();
    while let Some(range) = ranges.pop() {
        if range.len() == 1 {
            different.insert(range.start);
            continue;
        }
        let middle = range.start + range.len() / 2;
        ranges.extend([range.start..middle, middle..range.end].into_iter().filter(|half| !is_same(statements, half)));
    }
    let kept = remove_types(statements, &|number, _| different.contains(&number));
    // (two halves that change nothing alone can do it together)
    if !is_same(statements, &(0..kept)) {
        remove_types(statements, &|_, _| true);
    }
}
