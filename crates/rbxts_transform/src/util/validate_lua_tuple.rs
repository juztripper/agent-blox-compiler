//! `util/validateLuaTuple.ts`: signatures that disagree on whether they return one value or several.
//!
//! A `LuaTuple` is several return values and no table. Code that was written for one value (a generic, a callback)
//! would silently get the first one only.

use rustc_hash::FxHashMap;
use tsrs_ast::{Kind, Node, NodeFlags, Symbol};
use tsrs_checker::{ContextFlags, ElementFlags, ObjectFlags, Signature, SignatureKind, Type, TypeFlags};
use tsrs_core::P;

use crate::classes::transform_state::TransformState;
use crate::shared::diagnostics::errors;
use crate::util::traversal::{is_function_like, skip_downwards};
use crate::util::types::{get_type_arguments, is_lua_tuple_type, string_literal_value};

fn calls(state: &mut TransformState<'_>, t: P<Type>) -> &'static [P<Signature>] {
    state.checker.get_signatures_of_type_exported(t, SignatureKind::Call)
}

fn constructors(state: &mut TransformState<'_>, t: P<Type>) -> &'static [P<Signature>] {
    state.checker.get_signatures_of_type_exported(t, SignatureKind::Construct)
}

fn return_type(state: &mut TransformState<'_>, signature: P<Signature>) -> P<Type> {
    state.checker.get_return_type_of_signature_exported(signature)
}

/// `ts.singleOrUndefined`
fn single<T: Copy>(items: &[T]) -> Option<T> {
    match items {
        &[item] => Some(item),
        _ => None,
    }
}

fn is_union(t: P<Type>) -> bool {
    t.flags().intersects(TypeFlags::Union)
}

/// A union with a `LuaTuple` in it that is none itself.
pub fn is_mixed_tuple_union(state: &mut TransformState<'_>, t: P<Type>) -> bool {
    is_union(t) && !is_lua_tuple_type(state, t) && t.types().iter().any(|&part| is_lua_tuple_type(state, part))
}

/// `introducesTuple`: specializing a generic cannot change how many values its implementation returns.
fn introduces_tuple(state: &mut TransformState<'_>, from: P<Type>, to: P<Type>) -> bool {
    is_lua_tuple_type(state, to) && !is_lua_tuple_type(state, from)
}

/// rbxts-rs: the signature is of Luau code, in a declaration file or behind `declare`. What it says about `LuaTuple` is
/// said on purpose: it returns, or takes a callback that returns, one value or several.
pub fn describes_luau(signature: P<Signature>) -> bool {
    signature.declaration().is_some_and(|declaration| declaration.flags().intersects(NodeFlags::Ambient))
}

/// rbxts-rs: `T extends [infer U] ? U : LuaTuple<T>`, a conditional type with a `LuaTuple` as one of its results.
pub fn has_tuple_branch(state: &mut TransformState<'_>, t: P<Type>) -> bool {
    fn is_tuple_branch(state: &mut TransformState<'_>, branch: P<Node>) -> bool {
        let t = state.checker.get_type_from_type_node_exported(branch);
        is_lua_tuple_type(state, t) || has_tuple_branch(state, t)
    }
    if !t.flags().intersects(TypeFlags::Conditional) {
        return false;
    }
    let node = t.as_conditional_type().root().and_then(|root| root.get().node());
    let node = node.expect("a conditional type has a node").as_conditional_type_node();
    is_tuple_branch(state, node.true_type) || is_tuple_branch(state, node.false_type)
}

/// `getTupleParameter`: `T` of `LuaTuple<T>`, which is the intersection of `T` and the nominal tuple marker.
fn get_tuple_parameter(state: &mut TransformState<'_>, t: P<Type>) -> Option<P<Type>> {
    if t.flags().intersects(TypeFlags::Intersection) && t.types().len() == 2 && is_lua_tuple_type(state, t) {
        return t.types().iter().copied().find(|part| part.is_type_parameter());
    }
    None
}

/// An alternative of a union, and the one that it became.
type UnionPair = (P<Type>, Option<P<Type>>);

/// `getUnionPairs`: the alternatives of two unions, matched by declaration, since instantiation can reorder a union.
fn get_union_pairs(from: P<Type>, to: P<Type>) -> Option<Vec<UnionPair>> {
    if !is_union(to) || from.types().len() != to.types().len() {
        return None;
    }
    let targets: FxHashMap<Option<P<Symbol>>, P<Type>> = to.types().iter().map(|&t| (t.symbol(), t)).collect();
    (targets.len() == to.types().len())
        .then(|| from.types().iter().map(|&t| (t, t.symbol().and_then(|s| targets.get(&Some(s)).copied()))).collect())
}

/// `checker.isTypeParameterPossiblyReferenced`
// rbxts-rs: private in tsrs, so its walk is repeated here with the checker's public lookups.
fn is_type_parameter_possibly_referenced(state: &mut TransformState<'_>, parameter: P<Type>, node: P<Node>) -> bool {
    let Some(symbol) = parameter.symbol() else { return true };
    let &[declaration] = symbol.declarations() else { return true };
    let container = declaration.parent();
    let mut current = Some(node);
    while current != container {
        let Some(node) = current else { return true };
        if node.kind() == Kind::Block
            || node.kind() == Kind::ConditionalType
                && contains_reference(state, parameter, node.as_conditional_type_node().extends_type)
        {
            return true;
        }
        current = node.parent();
    }
    contains_reference(state, parameter, node)
}

/// The `containsReference` of `isTypeParameterPossiblyReferenced`. A type parameter of a signature is never `this`.
fn contains_reference(state: &mut TransformState<'_>, parameter: P<Type>, node: P<Node>) -> bool {
    match node.kind() {
        Kind::TypeReference => {
            let name = node.as_type_reference_node().type_name;
            if node.type_arguments().is_empty()
                && state.checker.get_symbol_at_location_exported(name) == parameter.symbol()
            {
                return true;
            }
        }
        Kind::TypeQuery => {
            let first = tsrs_ast::get_first_identifier(node.as_type_query_node().expr_name);
            if tsrs_ast::is_this_identifier(first) {
                return true;
            }
            let Some(symbol) = state.checker.get_symbol_at_location_exported(first) else { return true };
            let scope = parameter.symbol().and_then(|s| s.declarations().first()?.parent());
            let is_in_scope = symbol
                .declarations()
                .iter()
                .any(|&d| std::iter::successors(Some(d), |n| n.parent()).any(|ancestor| Some(ancestor) == scope));
            return is_in_scope || node.type_arguments().iter().any(|&a| contains_reference(state, parameter, a));
        }
        Kind::MethodDeclaration | Kind::MethodSignature => {
            let return_type = node.type_node();
            return return_type.is_none() && node.body().is_some()
                || node.type_parameters().iter().any(|&p| contains_reference(state, parameter, p))
                || node.parameters().iter().any(|&p| contains_reference(state, parameter, p))
                || return_type.is_some_and(|r| contains_reference(state, parameter, r));
        }
        _ => {}
    }
    node.for_each_child(&mut |child| contains_reference(state, parameter, child))
}

/// `isCallbackTupleParameter`: TypeScript can infer the entire branded union for `T` in `() => LuaTuple<T>`. That is
/// only accepted when no other input relies on `T` as a single value.
struct CallbackTupleParameter<'s, 'a> {
    state: &'s mut TransformState<'a>,
    parameter: P<Type>,
}

impl CallbackTupleParameter<'_, '_> {
    fn check(&mut self, signature: P<Signature>) -> bool {
        let target = signature.target().expect("an instantiated signature has a target");
        if self.has_other_inputs(target, signature) {
            return false;
        }

        let mut found = false;
        for (i, &input) in target.parameters().iter().enumerate() {
            if !self.references(input, None) {
                continue;
            }
            let from = self.state.checker.get_type_of_symbol_exported(input);
            let to = self.state.checker.get_type_of_symbol_exported(signature.parameters()[i]);
            if !self.is_tuple_callback(from, to) {
                return false;
            }
            found = true;
        }
        if !found {
            return false;
        }

        let from = return_type(self.state, target);
        let to = return_type(self.state, signature);
        from == to
            || get_tuple_parameter(self.state, from) == Some(self.parameter)
            || is_lua_tuple_type(self.state, from)
                && (self.every_result_slot(from, |this, t, flags| this.is_forwarded_spread(t, flags))
                    || self.every_result_slot(to, |this, t, _| this.is_result_callback(t)))
            || self.is_tuple_callback(from, to)
    }

    fn is_possibly_referenced(&mut self, node: P<Node>) -> bool {
        is_type_parameter_possibly_referenced(self.state, self.parameter, node)
    }

    /// Declarations in another alias are outside the parameter's scope, so unchanged types are looked for first.
    fn references(&mut self, input: P<Symbol>, resolved: Option<P<Symbol>>) -> bool {
        if let Some(resolved) = resolved
            && self.state.checker.get_type_of_symbol_exported(input)
                == self.state.checker.get_type_of_symbol_exported(resolved)
        {
            return false;
        }
        input.value_declaration().is_none_or(|declaration| self.is_possibly_referenced(declaration))
    }

    /// The receiver and constrained arguments can also pass `T` to a single-value consumer.
    fn has_other_inputs(&mut self, source: P<Signature>, resolved: P<Signature>) -> bool {
        source.this_parameter().is_some_and(|this| self.references(this, resolved.this_parameter()))
            || source.declaration().is_some_and(|d| d.type_parameters().iter().any(|&t| self.is_possibly_referenced(t)))
    }

    fn is_tuple_callback(&mut self, t: P<Type>, resolved: P<Type>) -> bool {
        let t = self.state.checker.get_non_nullable_type(t);
        let resolved = self.state.checker.get_non_nullable_type(resolved);
        // a union exposes only the members shared by all of its alternatives
        if !is_union(t) {
            return self.is_tuple_callback_part(t, resolved);
        }
        get_union_pairs(t, resolved).is_some_and(|pairs| {
            pairs.into_iter().all(|(part, other)| other.is_some_and(|other| self.is_tuple_callback_part(part, other)))
        })
    }

    fn is_tuple_callback_part(&mut self, t: P<Type>, resolved: P<Type>) -> bool {
        let callbacks = calls(self.state, t);
        let after = calls(self.state, resolved);
        if callbacks.is_empty()
            || callbacks.len() != after.len()
            || !constructors(self.state, t).is_empty()
            || !self.state.checker.get_index_infos_of_type_exported(t).is_empty()
        {
            return false;
        }
        for &property in self.state.checker.get_properties_of_type_exported(t) {
            let other = self.state.checker.get_property_of_type_exported(resolved, property.name());
            if self.references(property, other) {
                return false;
            }
        }
        callbacks.iter().zip(after).all(|(&callback, &after)| {
            let returned = return_type(self.state, callback);
            get_tuple_parameter(self.state, returned) == Some(self.parameter)
                && !self.has_other_inputs(callback, after)
                && !callback
                    .parameters()
                    .iter()
                    .enumerate()
                    .any(|(i, &arg)| self.references(arg, after.parameters().get(i).copied()))
        })
    }

    /// `isForwardedSpread`: a variadic slot can expand to a stored callback, even inside a conditional type.
    fn is_forwarded_spread(&mut self, t: P<Type>, flags: ElementFlags) -> bool {
        if !flags.intersects(ElementFlags::Variadic) {
            return false;
        }
        if t.is_type_parameter() {
            return true;
        }
        if !t.object_flags().intersects(ObjectFlags::Mapped) {
            return false;
        }
        let declaration = t.symbol().and_then(|s| s.declarations().first().copied());
        let Some(value) = declaration.and_then(|d| d.type_node()) else { return false };

        // pcall and xpcall use T only for the number of error slots
        if !self.is_possibly_referenced(value) {
            return true;
        }

        // inspect the mapped value before indexing so a conditional first slot cannot be hidden by the number index
        let declared = self.state.checker.get_type_from_type_node_exported(value);
        let item =
            if declared.is_type_parameter() { self.state.checker.get_number_index_type(t) } else { Some(declared) };
        item.is_some_and(|item| {
            item.flags().intersects(TypeFlags::IndexedAccess)
                && item.as_indexed_access_type().object_type() == Some(self.parameter)
        })
    }

    /// `everyResultSlot`: every value that the tuple holds is a plain one, or passes the check.
    fn every_result_slot(
        &mut self,
        t: P<Type>,
        check: impl Fn(&mut Self, P<Type>, ElementFlags) -> bool + Copy,
    ) -> bool {
        let one = [t];
        let parts = if is_union(t) { t.types() } else { &one[..] };
        parts.iter().all(|part| {
            let row = part
                .flags()
                .intersects(TypeFlags::Intersection)
                .then(|| part.types().iter().copied().find(|t| t.is_tuple_type()))
                .flatten();
            let Some(row) = row else { return false };
            let flags = row.target().expect("a tuple reference has a target").as_tuple_type().element_flags();
            get_type_arguments(self.state, row).iter().enumerate().all(|(i, &item)| {
                item.flags().intersects(TypeFlags::Primitive | TypeFlags::Never)
                    || flags.get(i).is_some_and(|&flags| check(self, item, flags))
            })
        })
    }

    /// `isResultCallback`: after expansion a callback must already promise its return convention and expose only
    /// scalar results.
    fn is_result_callback(&mut self, item: P<Type>) -> bool {
        let Some(&declaration) = item.symbol().and_then(|s| s.declarations().first()) else { return false };
        if declaration.kind() != Kind::FunctionType
            || !declaration.parameters().is_empty()
            || !declaration.type_parameters().is_empty()
        {
            return false;
        }
        let Some(result) = declaration.type_node() else { return false };
        let result = self.state.checker.get_type_from_type_node_exported(result);
        if result.flags().intersects(TypeFlags::Primitive) {
            return true;
        }
        let Some(&callback) = calls(self.state, item).first() else { return false };
        let returned = return_type(self.state, callback);
        is_lua_tuple_type(self.state, result) && self.every_result_slot(returned, |_, _, _| false)
    }
}

/// `getMemberType`: the type of the property that an access or a property name names.
pub fn get_member_type(state: &mut TransformState<'_>, receiver: P<Type>, node: P<Node>) -> Option<P<Type>> {
    let node = match node.kind() {
        Kind::PropertyAccessExpression => node.as_property_access_expression().name,
        _ => node,
    };
    if tsrs_ast::is_property_name(node) && node.kind() != Kind::ComputedPropertyName {
        return state.checker.get_type_of_property_of_type_exported(receiver, node.text());
    }
    let key = match node.kind() {
        Kind::ElementAccessExpression => node.as_element_access_expression().argument_expression,
        Kind::ComputedPropertyName => node.expression()?,
        _ => return None,
    };
    let key = state.get_type(key);
    if let Some(name) = string_literal_value(key) {
        return state.checker.get_type_of_property_of_type_exported(receiver, name);
    }
    if key.flags().intersects(TypeFlags::NumberLiteral) {
        let name = state.checker.type_to_string_exported(key);
        return state.checker.get_type_of_property_of_type_exported(receiver, &name);
    }
    None
}

/// `hasSingleValueDeclaration`: the function was declared to return one value, whatever this instantiation says.
pub fn has_single_value_declaration(
    state: &mut TransformState<'_>,
    signature: P<Signature>,
    callee: P<Node>,
    receiver_type: Option<P<Type>>,
) -> bool {
    let Some(declaration) = signature.declaration().filter(|&d| tsrs_ast::is_function_like(d)) else { return false };
    let original = get_declaration_signature(state, declaration);
    let original = return_type(state, original);
    if is_lua_tuple_type(state, original) || describes_luau(signature) && has_tuple_branch(state, original) {
        return false;
    }
    if tsrs_ast::is_function_like_declaration(declaration) || original.flags().intersects(TypeFlags::IndexedAccess) {
        return true;
    }

    // a member can inherit a lookup like Read<T[K]> through an ordinary type parameter
    if !original.is_type_parameter() {
        return false;
    }
    let receiver = receiver_type.or_else(|| {
        tsrs_ast::is_access_expression(callee).then(|| state.get_type(callee.expression().expect("an access has one")))
    });
    let Some(receiver) = receiver.map(|t| state.checker.get_non_nullable_type(t)) else { return false };
    if !receiver.object_flags().intersects(ObjectFlags::Reference) {
        return false;
    }
    let Some(member) = receiver.target().and_then(|target| get_member_type(state, target, callee)) else {
        return false;
    };
    let member = state.checker.get_non_nullable_type(member);
    let signatures = calls(state, member).iter().chain(constructors(state, member));
    signatures.copied().any(|s| {
        s.declaration() == Some(declaration) && return_type(state, s).flags().intersects(TypeFlags::IndexedAccess)
    })
}

fn incompatible_returns(state: &mut TransformState<'_>, from: P<Type>, to: P<Type>) -> bool {
    from != to
        && !from.flags().intersects(TypeFlags::Never)
        && !to.flags().intersects(TypeFlags::Void | TypeFlags::Never | TypeFlags::Any)
        && is_lua_tuple_type(state, from) != is_lua_tuple_type(state, to)
}

/// The only signature that a callback can be called with.
fn single_call(state: &mut TransformState<'_>, t: P<Type>) -> Option<P<Signature>> {
    let t = state.checker.get_non_nullable_type(t);
    single(calls(state, t))
}

fn incompatible_callback_returns(state: &mut TransformState<'_>, from: P<Type>, to: P<Type>) -> bool {
    if from == to {
        return false;
    }
    let (Some(source), Some(target)) = (single_call(state, from), single_call(state, to)) else { return false };
    let (source, target) = (return_type(state, source), return_type(state, target));
    incompatible_returns(state, source, target)
}

fn incompatible_signatures(state: &mut TransformState<'_>, source: P<Signature>, target: P<Signature>) -> bool {
    let from = return_type(state, source);
    let to = return_type(state, target);
    // rbxts-rs: `(value, key) => LuaTuple<[V, K]> | V` in the typings of charm, vide and sift: the callback decides
    let takes_both = describes_luau(target) && is_mixed_tuple_union(state, to);
    if !takes_both && (incompatible_returns(state, from, to) || incompatible_callback_returns(state, from, to)) {
        return true;
    }

    // assigning a generic function can specialize it without a call or an explicit type argument
    let is_generic = !source.type_parameters().is_empty();
    if is_generic && specializes_tuple(state, source, from, to) {
        return true;
    }

    // callback arguments flow from the caller to the implementation
    (0..source.parameters().len()).any(|i| {
        let parameter = state.checker.get_type_at_position_exported(source, i);
        let argument = state.checker.get_type_at_position_exported(target, i);
        is_generic && parameter.is_type_parameter() && introduces_tuple(state, parameter, argument)
            || incompatible_callback_returns(state, argument, parameter)
    })
}

fn incompatible_callback(state: &mut TransformState<'_>, from: P<Type>, to: P<Type>) -> bool {
    // one implementation must satisfy every overload, while a caller can select one matching overload
    fn compare(state: &mut TransformState<'_>, source: &[P<Signature>], target: &[P<Signature>]) -> bool {
        match (source, target) {
            (&[source], _) => target.iter().any(|&t| incompatible_signatures(state, source, t)),
            (&[_, _, ..], &[target]) => source.iter().all(|&s| incompatible_signatures(state, s, target)),
            _ => false,
        }
    }

    if from == to {
        return false;
    }
    let from = state.checker.get_non_nullable_type(from);
    let (from_calls, from_constructors) = (calls(state, from), constructors(state, from));
    if from_calls.is_empty() && from_constructors.is_empty() {
        return false;
    }
    let to = state.checker.get_non_nullable_type(to);
    let (to_calls, to_constructors) = (calls(state, to), constructors(state, to));
    compare(state, from_calls, to_calls) || compare(state, from_constructors, to_constructors)
}

fn is_structured_type(t: P<Type>) -> bool {
    t.flags().intersects(TypeFlags::StructuredType)
}

fn unwrap_optional(state: &mut TransformState<'_>, t: P<Type>) -> P<Type> {
    if is_union(t) && t.types().iter().any(|&t| is_structured_type(t)) {
        return state.checker.get_non_nullable_type(t);
    }
    t
}

/// Expanding generics are bounded independently for each declaration.
const MAX_SPECIALIZATIONS_PER_DECLARATION: usize = 8;

/// What a type was declared by, for the bound above.
#[derive(PartialEq, Eq, Hash)]
enum Owner {
    Symbol(P<Symbol>),
    Type(P<Type>),
}

type CheckedPairs = Vec<(P<Type>, P<Type>)>;

struct Specializations {
    checked: FxHashMap<Owner, CheckedPairs>,
    /// See [`describes_luau`].
    describes_luau: bool,
}

/// `specializesTuple`: follows type arguments and anonymous results without expanding classes, interfaces or mapped
/// types. The types belong to `signature`.
fn specializes_tuple(
    state: &mut TransformState<'_>,
    signature: P<Signature>,
    source: P<Type>,
    target: P<Type>,
) -> bool {
    let mut checked = Specializations { checked: FxHashMap::default(), describes_luau: describes_luau(signature) };
    specializes(state, &mut checked, source, target)
}

fn specializes_any(
    state: &mut TransformState<'_>,
    checked: &mut Specializations,
    from: &[P<Type>],
    to: &[P<Type>],
) -> bool {
    from.iter().zip(to).any(|(&from, &to)| specializes(state, checked, from, to))
}

/// The `visit` of `specializesTuple`.
fn specializes(state: &mut TransformState<'_>, checked: &mut Specializations, from: P<Type>, to: P<Type>) -> bool {
    if from == to || from.flags().intersects(TypeFlags::Never) {
        return false;
    }
    if introduces_tuple(state, from, to) {
        // rbxts-rs: roblox-ts refuses `get<T extends Id[]>(...): FlattenTuple<T>` of jecs
        return !(checked.describes_luau && has_tuple_branch(state, from));
    }
    let from = unwrap_optional(state, from);
    let to = unwrap_optional(state, to);
    if !is_structured_type(from) || !is_structured_type(to) {
        return false;
    }

    // a recursive factory can produce infinitely many fresh types for a single declaration
    let flags = from.object_flags();
    let alias = |t: P<Type>| t.alias().and_then(|a| a.symbol());
    let owner = if flags.intersects(ObjectFlags::Reference) { alias(from) } else { from.symbol() };
    let pairs = checked.checked.entry(owner.map_or(Owner::Type(from), Owner::Symbol)).or_default();
    if pairs.len() >= MAX_SPECIALIZATIONS_PER_DECLARATION {
        return incompatible_callback_returns(state, from, to);
    }
    if pairs.contains(&(from, to)) {
        return false;
    }
    pairs.push((from, to));

    if is_union(from)
        && let Some(pairs) = get_union_pairs(from, to)
        && pairs.into_iter().any(|(part, other)| other.is_some_and(|other| specializes(state, checked, part, other)))
    {
        return true;
    }

    // an alias like Api<T, K> = Box<T[K]> can hide a second substitution
    // in LuaTuple<T> the signature already specifies multiple returns
    if let (Some(from_alias), Some(to_alias)) = (from.alias(), to.alias())
        && from_alias.symbol() == to_alias.symbol()
        && get_tuple_parameter(state, from).is_none()
        && specializes_any(state, checked, from_alias.type_arguments(), to_alias.type_arguments())
    {
        return true;
    }

    if from.symbol() == to.symbol() && (flags & to.object_flags()).intersects(ObjectFlags::Reference) {
        let (from, to) = (get_type_arguments(state, from), get_type_arguments(state, to));
        return specializes_any(state, checked, from, to);
    }
    if !flags.intersects(ObjectFlags::Anonymous) {
        return false;
    }
    if let (Some(before), Some(after)) = (single(calls(state, from)), single(calls(state, to))) {
        let (before, after) = (return_type(state, before), return_type(state, after));
        return specializes(state, checked, before, after);
    }
    state.checker.get_properties_of_type_exported(from).iter().any(|&property| {
        // a plain data property never changes how many values are returned
        let t = state.checker.get_type_of_symbol_exported(property);
        is_structured_type(t)
            && state
                .checker
                .get_type_of_property_of_type_exported(to, property.name())
                .is_some_and(|resolved| specializes(state, checked, t, resolved))
    })
}

/// `validateTupleAssignment`: a function used where one with the other kind of return is expected.
pub fn validate_tuple_assignment(state: &mut TransformState<'_>, node: P<Node>, from: P<Type>, to: P<Type>) {
    if incompatible_callback(state, from, to)
        && state.multi_transform_state.is_reported_by_no_lua_tuple_callback.insert(node)
    {
        state.add_diagnostic(errors::no_lua_tuple_callback(node));
    }
}

/// `getDeclarationSignature`
pub fn get_declaration_signature(state: &mut TransformState<'_>, node: P<Node>) -> P<Signature> {
    state.checker.get_signature_from_declaration_exported(node)
}

/// rbxts-rs: a function written as the callback of Luau code that takes one value or several (`(value, key) =>
/// LuaTuple<[V, K]> | undefined`, as in `Sift.Dictionary.map`). No TypeScript code calls it, so each of its returns can
/// give what it has.
pub fn is_callback_with_both_returns(state: &mut TransformState<'_>, node: P<Node>) -> bool {
    if !matches!(node.kind(), Kind::ArrowFunction | Kind::FunctionExpression) || tsrs_ast::is_async_function(node) {
        return false;
    }
    let Some(contextual) = state.checker.get_contextual_type_exported(node, ContextFlags::None) else { return false };
    let Some(target) = single_call(state, contextual) else { return false };
    let result = return_type(state, target);
    describes_luau(target) && is_mixed_tuple_union(state, result)
}

/// `validateTupleDeclaration`: a function that returns either several values or one, or that its overloads describe
/// differently.
pub fn validate_tuple_declaration(state: &mut TransformState<'_>, node: P<Node>) {
    let signature = get_declaration_signature(state, node);
    let t = return_type(state, signature);
    if is_mixed_tuple_union(state, t) && !is_callback_with_both_returns(state, node) {
        state.add_diagnostic(errors::no_mixed_lua_tuple_return(node));
    }
    if tsrs_ast::is_async_function(node)
        && let Some(awaited) = state.checker.get_awaited_type_exported(t)
        && is_lua_tuple_type(state, awaited)
    {
        let call = tuple_call_in(state, node);
        add_type_argument_error(state, node, call);
    }
    if matches!(node.kind(), Kind::FunctionDeclaration | Kind::MethodDeclaration)
        && tsrs_checker::emitresolver::is_implementation_of_overload(state.checker, node)
    {
        let t = state.get_type(node);
        if calls(state, t).iter().any(|&overload| incompatible_signatures(state, signature, overload)) {
            state.add_diagnostic(errors::no_lua_tuple_callback(node));
        }
    }
}

/// `validateTupleSignature`: a type argument that is a `LuaTuple` where the generic expects one value.
pub fn validate_tuple_signature(state: &mut TransformState<'_>, node: P<Node>, signature: P<Signature>) -> bool {
    let Some(target) = signature.target() else { return true };
    let args = state.checker.get_type_arguments_for_resolved_signature(signature);
    if args.is_empty() {
        return true;
    }
    let is_unsafe = args.iter().zip(target.type_parameters()).any(|(&arg, &parameter)| {
        introduces_tuple(state, parameter, arg) && !CallbackTupleParameter { state, parameter }.check(signature)
            || state
                .checker
                .get_constraint_of_type_parameter_exported(parameter)
                .is_some_and(|constraint| incompatible_callback(state, arg, constraint))
    });
    if !is_unsafe {
        let (from, to) = (return_type(state, target), return_type(state, signature));
        if !specializes_tuple(state, target, from, to) {
            return true;
        }
    }
    let arguments =
        if matches!(node.kind(), Kind::CallExpression | Kind::NewExpression) { node.arguments() } else { &[] };
    let call = arguments.iter().find_map(|&argument| tuple_call_in(state, argument));
    add_type_argument_error(state, node, call);
    false
}

fn add_type_argument_error(state: &mut TransformState<'_>, node: P<Node>, call: Option<P<Node>>) {
    state.add_diagnostic(match call {
        Some(call) => errors::no_lua_tuple_type_argument_for(node, call),
        None => errors::no_lua_tuple_type_argument(node),
    });
}

/// rbxts-rs: the call whose several values an argument is or returns: `store.GetAsync(key)` in
/// `() => store.GetAsync(key)`, for the suggestion.
fn tuple_call_in(state: &mut TransformState<'_>, argument: P<Node>) -> Option<P<Node>> {
    fn returned(node: P<Node>, is_it: &mut dyn FnMut(P<Node>) -> bool) -> Option<P<Node>> {
        if node.kind() == Kind::ReturnStatement {
            return node.expression().filter(|&value| is_it(value));
        }
        let mut found = None;
        if !is_function_like(node) {
            node.for_each_child(&mut |child| {
                found = returned(child, is_it);
                found.is_some()
            });
        }
        found
    }
    let mut is_tuple_call = |value: P<Node>| {
        skip_downwards(value).kind() == Kind::CallExpression && {
            let t = state.get_type(value);
            is_lua_tuple_type(state, t)
        }
    };
    let argument = skip_downwards(argument);
    let value = match argument.kind() {
        Kind::ArrowFunction | Kind::FunctionExpression | Kind::FunctionDeclaration | Kind::MethodDeclaration => {
            let body = argument.body()?;
            if body.kind() == Kind::Block {
                returned(body, &mut is_tuple_call)
            } else {
                Some(body).filter(|&body| is_tuple_call(body))
            }
        }
        _ => Some(argument).filter(|&argument| is_tuple_call(argument)),
    };
    value.map(skip_downwards)
}

/// `getValidatedSignature`: the signature that a call resolved to, or `None` when it was reported.
pub fn get_validated_signature(state: &mut TransformState<'_>, node: P<Node>) -> Option<P<Signature>> {
    let signature = state.checker.get_resolved_signature_exported(node);
    validate_tuple_signature(state, node, signature).then_some(signature)
}
