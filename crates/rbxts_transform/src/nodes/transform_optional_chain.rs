//! `nodes/transformOptionalChain.ts`: property accesses, element accesses and calls, flattened into a chain so
//! that `?.` links get their nil checks.

use rbxts_luau::{AssignmentOperator, BinaryOperator, Effects, ElseBody, Expr, Stmt, create, globals};
use rustc_hash::FxHashMap;
use tsrs_ast::{Kind, Node};
use tsrs_core::P;

use crate::classes::prereqs::{Prereqs, as_any_identifier, is_same_temp, temp_id};
use crate::classes::transform_state::TransformState;
use crate::nodes::expressions::transform_call_expression::{
    PropertyKey, transform_call_expression_inner, transform_element_call_access,
    transform_element_call_expression_inner, transform_property_call_expression_inner,
};
use crate::nodes::expressions::transform_element_access_expression::transform_element_access_expression_inner;
use crate::nodes::expressions::transform_expression::transform_expression;
use crate::nodes::expressions::transform_property_access_expression::transform_property_access_expression_inner;
use crate::plugins::backend::{OptionalCall, OptionalReceiver};
use crate::shared::diagnostics::errors;
use crate::util::convert_to_indexable_expression::convert_to_indexable_expression;
use crate::util::ensure_transform_order::transform_arguments;
use crate::util::evaluation::effects::{can_discard, effects_commute, get_effects, get_effects_of_statements};
use crate::util::evaluation::facts::is_constant_reference;
use crate::util::evaluation::substitute::{substitute_expr, substitute_stmts};
use crate::util::is_method::is_method;
use crate::util::symbols::{is_used_as_statement, readable_name};
use crate::util::traversal::skip_downwards;
use crate::util::types::{can_be_false, get_first_defined_symbol};
use crate::util::value_to_id_str::value_to_id_str;
use crate::util::wrap_expression_statement::wrap_expression_statement;
use crate::util::wrap_return_if_lua_tuple::wrap_return_if_lua_tuple;
use rbxts_plugin::AccessPosition;

/// One link of a chain (`ChainItem`).
#[derive(Clone, Copy, Debug)]
pub enum ChainItemKind {
    /// `a.name`.
    PropertyAccess {
        /// The property's name.
        name: &'static str,
    },
    /// `a[expression]`.
    ElementAccess {
        /// The index expression.
        expression: P<Node>,
    },
    /// `f(…)`, a call of anything but a property or element access.
    Call,
    /// `a.name(…)`.
    PropertyCall {
        /// The callee, `a.name`.
        expression: P<Node>,
        /// The method's name.
        name: &'static str,
        /// The call itself is optional (`a.name?.(…)`).
        call_optional: bool,
    },
    /// `a[index](…)`.
    ElementCall {
        /// The callee, `a[index]`.
        expression: P<Node>,
        /// The call itself is optional (`a[index]?.(…)`).
        call_optional: bool,
    },
}

/// `ChainItem`
#[derive(Clone, Copy, Debug)]
pub struct ChainItem {
    /// What the link does.
    pub kind: ChainItemKind,
    /// The link's node (the access or call expression).
    pub node: P<Node>,
    /// The link is reached through `?.` (on its object: `a?.b`, `a?.b()`).
    pub optional: bool,
}

impl ChainItem {
    fn args(&self) -> &'static [P<Node>] {
        self.node.arguments()
    }

    fn is_compound_call(&self) -> bool {
        matches!(self.kind, ChainItemKind::PropertyCall { .. } | ChainItemKind::ElementCall { .. })
    }

    fn call_optional(&self) -> bool {
        match self.kind {
            ChainItemKind::PropertyCall { call_optional, .. } | ChainItemKind::ElementCall { call_optional, .. } => {
                call_optional
            }
            _ => false,
        }
    }

    /// The access expression of a compound call.
    fn access(&self) -> P<Node> {
        match self.kind {
            ChainItemKind::PropertyCall { expression, .. } | ChainItemKind::ElementCall { expression, .. } => {
                expression
            }
            _ => unreachable!("not a compound call"),
        }
    }
}

fn has_question_dot(node: P<Node>) -> bool {
    node.question_dot_token().is_some()
}

/// `flattenOptionalChain`: the chain items from the innermost receiver out, and that receiver.
pub fn flatten_optional_chain(mut expression: P<Node>) -> (Vec<ChainItem>, P<Node>) {
    let mut chain = Vec::new();
    loop {
        match expression.kind() {
            Kind::PropertyAccessExpression => {
                let access = expression.as_property_access_expression();
                chain.push(ChainItem {
                    kind: ChainItemKind::PropertyAccess { name: access.name.text() },
                    node: expression,
                    optional: has_question_dot(expression),
                });
                expression = access.expression;
            }
            Kind::ElementAccessExpression => {
                let access = expression.as_element_access_expression();
                chain.push(ChainItem {
                    kind: ChainItemKind::ElementAccess { expression: access.argument_expression },
                    node: expression,
                    optional: has_question_dot(expression),
                });
                expression = access.expression;
            }
            Kind::CallExpression => {
                // this is a bit of a mess..
                let sub_exp = skip_downwards(expression.expression().expect("a call has a callee"));
                let call_optional = has_question_dot(expression);
                match sub_exp.kind() {
                    Kind::PropertyAccessExpression => {
                        let access = sub_exp.as_property_access_expression();
                        chain.push(ChainItem {
                            kind: ChainItemKind::PropertyCall {
                                expression: sub_exp,
                                name: access.name.text(),
                                call_optional,
                            },
                            node: expression,
                            optional: has_question_dot(sub_exp),
                        });
                        expression = access.expression;
                    }
                    Kind::ElementAccessExpression => {
                        let access = sub_exp.as_element_access_expression();
                        chain.push(ChainItem {
                            kind: ChainItemKind::ElementCall { expression: sub_exp, call_optional },
                            node: expression,
                            optional: has_question_dot(sub_exp),
                        });
                        expression = access.expression;
                    }
                    _ => {
                        chain.push(ChainItem { kind: ChainItemKind::Call, node: expression, optional: call_optional });
                        expression = sub_exp;
                    }
                }
            }
            // `a?.b!.c`: the rest of the chain stays inside the nil check
            Kind::NonNullExpression if tsrs_ast::is_optional_chain(expression) => {
                expression = expression.expression().expect("a non-null expression has an expression");
            }
            _ => break,
        }
    }
    chain.reverse();
    (chain, expression)
}

/// rbxts-rs: after a `super(…)` that isn't a statement of the constructor itself, the properties of the class are set
/// (`TransformState::after_super`). `call` is that of the base class's constructor, a plugin's as well.
fn finish_super_call(state: &TransformState<'_>, prereqs: &mut Prereqs, item: &ChainItem, call: Expr) -> Expr {
    let is_super_call = item.node.kind() == Kind::CallExpression
        && item.node.expression().is_some_and(|callee| callee.kind() == Kind::SuperKeyword);
    // (one that is no call any more has been through here)
    let Some(initialize) = state.after_super.clone().filter(|_| is_super_call && call.is_call()) else { return call };
    prereqs.push_list(wrap_expression_statement(call));
    prereqs.push(create::call_statement(create::call(initialize.into(), Vec::new())));
    if is_used_as_statement(state, item.node) { Expr::None } else { globals::self_() }
}

/// One chain link on its compiled base. The link is offered to plugins first (rbxts-rs: docs/design.md, "Plugins"): the
/// expression hooks of its kind, then, for a call, the call plugins.
pub(crate) fn transform_chain_item(
    state: &mut TransformState<'_>,
    prereqs: &mut Prereqs,
    base_expression: Expr,
    item: &ChainItem,
) -> Expr {
    let base_expression = match crate::plugins::dispatch::claim_chain_item(state, prereqs, item, base_expression) {
        Ok(claimed) => return finish_super_call(state, prereqs, item, claimed),
        Err(base_expression) => base_expression,
    };
    match item.kind {
        ChainItemKind::PropertyAccess { name } => {
            transform_property_access_expression_inner(state, prereqs, item.node, base_expression, name)
        }
        ChainItemKind::ElementAccess { expression } => {
            transform_element_access_expression_inner(state, prereqs, item.node, base_expression, expression)
        }
        ChainItemKind::Call => {
            let call = transform_call_expression_inner(state, prereqs, item.node, base_expression, item.args());
            finish_super_call(state, prereqs, item, call)
        }
        ChainItemKind::PropertyCall { expression, name, .. } => transform_property_call_expression_inner(
            state,
            prereqs,
            item.node,
            expression,
            base_expression,
            name,
            item.args(),
        ),
        ChainItemKind::ElementCall { expression, .. } => {
            transform_element_call_expression_inner(state, prereqs, item.node, expression, base_expression, item.args())
        }
    }
}

/// The callee of an optional call, read from its receiver.
fn read_callee(receiver: Expr, key: PropertyKey) -> Expr {
    let receiver = convert_to_indexable_expression(receiver);
    match key {
        PropertyKey::Name(name) => create::property(receiver, name),
        PropertyKey::Index(index) => create::computed_index(receiver, index),
    }
}

/// An optional call's value inside the nil check on its callee (roblox-ts's lowering): `function(self?, args)`, or
/// `None` after the error for a macro, which cannot be called optionally.
pub(crate) fn transform_optional_call_value(
    state: &mut TransformState<'_>,
    prereqs: &mut Prereqs,
    item: &ChainItem,
    call: &OptionalCall,
) -> Option<Expr> {
    let callee = item.node.expression().expect("a call has a callee");
    let callee_type = state.get_type(callee);
    let exp_type = state.checker.get_non_optional_type(callee_type);
    let symbol = get_first_defined_symbol(state, exp_type);
    let r#macro = symbol.and_then(|s| state.macro_manager.get_property_call_macro(state.checker, s));
    if r#macro.is_some() {
        state.add_diagnostic(errors::no_optional_macro_call(item.node));
        return None;
    }
    let mut args = transform_arguments(state, prereqs, item.args());
    if let Some(self_arg) = &call.self_arg {
        args.insert(0, self_arg.clone());
    }
    Some(wrap_return_if_lua_tuple(state, item.node, create::call(call.function.clone(), args)))
}

/// `tempNameFor` in `createOrSetTempId`: a chain that initializes a variable names its temporary after it. (rbxts-rs: so
/// does a chain a plugin compiles with `compile_expr_named`, as the initializer of a variable of that name.)
pub(crate) fn temp_name_for(state: &TransformState<'_>, node: P<Node>) -> String {
    if let Some(name) = state.plugin_file.chain_names.get(&node) {
        return name.clone();
    }
    match node.parent() {
        Some(parent)
            if parent.kind() == Kind::VariableDeclaration
                && parent.name().is_some_and(|n| n.kind() == Kind::Identifier) =>
        {
            readable_name(parent.name().unwrap().text())
        }
        _ => "result".to_owned(),
    }
}

/// rbxts-rs: a name for the variable that holds a link's receiver: what was read last (`_humanoid`), or what the whole
/// chain is for.
fn receiver_name(state: &TransformState<'_>, chain: &[ChainItem], index: usize, base: &Expr) -> String {
    let member = match index.checked_sub(1).map(|i| chain[i].kind) {
        Some(ChainItemKind::PropertyAccess { name }) if rbxts_luau::is_valid_identifier(name) => {
            name[..1].to_lowercase() + &name[1..]
        }
        Some(_) => String::new(),
        None => value_to_id_str(base),
    };
    if member.is_empty() { temp_name_for(state, chain[chain.len() - 1].node) } else { member }
}

/// rbxts-rs: whether a link's receiver can be `false`, so that only `~= nil` tells whether the chain goes on.
fn receiver_can_be_false(state: &mut TransformState<'_>, item: &ChainItem) -> bool {
    let node = if item.is_compound_call() { item.access() } else { item.node };
    let t = state.get_type(node.expression().expect("a link has a receiver"));
    can_be_false(state, t)
}

fn nil_check(receiver: Expr, can_be_false: bool) -> Expr {
    if can_be_false { create::binary(receiver, BinaryOperator::Ne, Expr::Nil) } else { receiver }
}

/// rbxts-rs: `receiver and value`, or `if receiver ~= nil then value else nil` where the receiver can be `false`.
fn guarded(receiver: Expr, can_be_false: bool, value: Expr) -> Expr {
    if can_be_false {
        create::if_expr(nil_check(receiver, true), value, Expr::Nil)
    } else {
        create::binary(receiver, BinaryOperator::And, value)
    }
}

/// rbxts-rs: whether a chain can read the variable `base` each time instead of a copy: nothing that runs in between
/// assigns to it.
fn needs_no_copy(base: &Expr, effects: &Effects) -> bool {
    base.is_any_identifier() && effects_commute(&get_effects(base), effects)
}

/// The links after the one at `index`, up to the next `?.`, which is `index` then.
fn transform_unconditional_links(
    state: &mut TransformState<'_>,
    prereqs: &mut Prereqs,
    chain: &[ChainItem],
    mut value: Expr,
    index: &mut usize,
) -> Expr {
    *index += 1;
    while let Some(next) = chain.get(*index)
        && !next.optional
        && !next.call_optional()
    {
        value = transform_chain_item(state, prereqs, value, next);
        *index += 1;
    }
    value
}

/// The links from `index` on, applied to `base`.
///
/// rbxts-rs: roblox-ts keeps the value of the whole chain in one variable and nests an `if` statement for each `?.`.
/// Here each `?.` is an expression, `part and part.Name`. A receiver that isn't a variable gets a local of its own, so
/// that no member is read twice. Where a link needs statements, which only run if there is a receiver, it is an `if`
/// statement too, and so is a chain whose value nobody uses.
fn transform_links(
    state: &mut TransformState<'_>,
    prereqs: &mut Prereqs,
    chain: &[ChainItem],
    base: Expr,
    index: usize,
) -> Expr {
    transform_links_with(state, prereqs, chain, base, false, index)
}

/// [`transform_links`]; `is_guarded`: `base` is `nil` where the chain has ended before the link `index`.
fn transform_links_with(
    state: &mut TransformState<'_>,
    prereqs: &mut Prereqs,
    chain: &[ChainItem],
    mut base: Expr,
    mut is_guarded: bool,
    mut index: usize,
) -> Expr {
    let is_used = !is_used_as_statement(state, chain[chain.len() - 1].node);
    while let Some(item) = chain.get(index) {
        if item.call_optional() {
            return transform_optional_call(state, prereqs, chain, base, is_guarded, index);
        }
        if !item.optional {
            base = transform_chain_item(state, prereqs, base, item);
            index += 1;
            continue;
        }

        let can_be_false = receiver_can_be_false(state, item);
        let temp = temp_id(receiver_name(state, chain, index, &base));
        let mut branch = Prereqs::new();
        let value = transform_chain_item(state, &mut branch, temp.clone().into(), item);
        let mut value = transform_unconditional_links(state, &mut branch, chain, value, &mut index);

        if branch.statements.is_empty() && !value.is_none() && (is_used || index < chain.len()) {
            let receiver = if needs_no_copy(&base, &get_effects(&value)) {
                substitute_expr(&mut value, &FxHashMap::from_iter([(temp.id, base.clone())]));
                base
            } else {
                prereqs.push(create::local(temp.clone(), Some(base)));
                temp.into()
            };
            base = guarded(receiver, can_be_false, value);
            is_guarded = true;
            continue;
        }

        let mut rest = transform_links(state, &mut branch, chain, value, index);
        if is_used && !rest.is_none() {
            // the variable of the receiver becomes the value
            let result = temp_id(temp_name_for(state, chain[chain.len() - 1].node));
            let replacements = FxHashMap::from_iter([(temp.id, result.clone().into())]);
            let mut statements = branch.statements;
            substitute_stmts(&mut statements, &replacements);
            substitute_expr(&mut rest, &replacements);
            if !matches!(&rest, Expr::TemporaryIdentifier(id) if id.id == result.id) {
                statements.push(create::assignment(result.clone().into(), AssignmentOperator::Assign, rest));
            }
            prereqs.push(create::local(result.clone(), Some(base)));
            prereqs.push(create::if_stmt(
                nil_check(result.clone().into(), can_be_false),
                statements,
                ElseBody::default(),
            ));
            return result.into();
        }
        if !can_discard(&get_effects(&rest)) {
            // a macro can leave effects inside a non-call expression
            branch.push_list(wrap_expression_statement(rest));
        }
        let mut statements = branch.statements;
        let receiver = if needs_no_copy(&base, &get_effects_of_statements(&statements)) {
            substitute_stmts(&mut statements, &FxHashMap::from_iter([(temp.id, base.clone())]));
            base
        } else {
            prereqs.push(create::local(temp.clone(), Some(base)));
            temp.into()
        };
        prereqs.push(create::if_stmt(nil_check(receiver, can_be_false), statements, ElseBody::default()));
        return Expr::None;
    }
    base
}

/// The link `index`, a call that is optional itself (`a.f?.()`, `a?.f?.()`), and the links after it: the callee is read
/// into a variable, and called inside of a nil check. `base` is `nil` where the chain has ended before (`is_guarded`).
fn transform_optional_call(
    state: &mut TransformState<'_>,
    prereqs: &mut Prereqs,
    chain: &[ChainItem],
    mut base_expression: Expr,
    is_guarded: bool,
    mut index: usize,
) -> Expr {
    let item = &chain[index];
    let has_optional_receiver = item.optional || is_guarded;
    let last_node = chain[chain.len() - 1].node;
    let is_method_call = is_method(state, item.access());
    let is_super_call = tsrs_ast::is_super_property(item.access());
    // rbxts-rs: a `const` is its own copy
    if (has_optional_receiver || (is_method_call && !is_super_call))
        && !(base_expression.is_any_identifier() && is_constant_reference(&base_expression))
    {
        let name = receiver_name(state, chain, index, &base_expression);
        base_expression = prereqs.push_to_var(base_expression, &name);
    }
    let base = base_expression.clone();
    let self_param = (is_method_call && !is_super_call).then(|| base.clone());

    // the statements of a computed key with an optional receiver: placed inside the receiver's nil check, before
    // the callee read (`a?.[k()]?.()` does not run `k()` for a nil `a`)
    let mut key_statements: Vec<Stmt> = Vec::new();
    let key = match item.kind {
        ChainItemKind::ElementCall { expression, .. } => {
            // the key belongs after the receiver's nil check and before the callee's
            let mut key_prereqs = Prereqs::new();
            let (base, key) = transform_element_call_access(state, &mut key_prereqs, expression, base_expression);
            base_expression = base;
            if has_optional_receiver {
                key_statements = key_prereqs.statements;
            } else {
                prereqs.push_list(key_prereqs.statements);
            }
            key
        }
        ChainItemKind::PropertyCall { expression, name, .. } => {
            // rbxts-rs: a plugin's `property_key` for the callee
            match crate::plugins::dispatch::rewritten_key(state, expression, AccessPosition::Callee) {
                Some(key) => crate::plugins::dispatch::rewritten_callee_key(state, expression, &key),
                None => PropertyKey::Name(name.to_owned()),
            }
        }
        _ => unreachable!("not a compound call"),
    };
    let mut receiver = base_expression;

    let is_used = !is_used_as_statement(state, last_node);
    let callee_type = state.get_type(item.access());
    let can_be_false = can_be_false(state, callee_type);
    let name = match &key {
        PropertyKey::Name(name) if rbxts_luau::is_valid_identifier(name) => name.clone(),
        _ => temp_name_for(state, last_node),
    };
    let temp: Expr = temp_id(name).into();

    let call = OptionalCall {
        function: temp.clone(),
        self_arg: match (is_method_call, is_super_call) {
            (true, true) => Some(globals::self_()),
            (true, false) => Some(self_param.clone().expect("a method call has a self parameter")),
            (false, _) => None,
        },
        receiver: match (is_super_call, &self_param) {
            (true, _) => OptionalReceiver::Super,
            (false, Some(param)) => OptionalReceiver::Bound(param.clone()),
            (false, None) => OptionalReceiver::Unbound(receiver.clone()),
        },
    };
    // rbxts-rs: offered to plugins inside the nil check on the callee (docs/design.md, "Plugins")
    let mut branch = Prereqs::new();
    let value = crate::plugins::dispatch::lower_optional_call(state, &mut branch, item, &call);
    let value = value.map(|value| transform_unconditional_links(state, &mut branch, chain, value, &mut index));

    // the callee is read after the call was offered to plugins, so that a receiver `compile_receiver` binds is declared
    // before that read
    if let Some((bound, binding)) = state.plugin_file.optional_receivers.remove(&item.node) {
        prereqs.push(binding);
        receiver = bound;
    }
    let callee = read_callee(receiver, key);
    let id = as_any_identifier(temp.clone());
    if !has_optional_receiver {
        prereqs.push(create::local(id, Some(callee)));
    } else {
        let base_can_be_false = receiver_can_be_false(state, item);
        if key_statements.is_empty() {
            // `local _callback = props and props.callback`
            prereqs.push(create::local(id, Some(guarded(base, base_can_be_false, callee))));
        } else {
            prereqs.push(create::local(id, None));
            key_statements.push(create::assignment(temp.clone(), AssignmentOperator::Assign, callee));
            prereqs.push(create::if_stmt(nil_check(base, base_can_be_false), key_statements, ElseBody::default()));
        }
    }

    // rbxts-rs: `_callback and _callback(value)`
    if branch.statements.is_empty()
        && let Some(value) = &value
        && (is_used || index < chain.len())
    {
        let value = guarded(temp, can_be_false, value.clone());
        return transform_links_with(state, prereqs, chain, value, true, index);
    }

    let value = match value {
        Some(value) => transform_links(state, &mut branch, chain, value, index),
        None => Expr::None,
    };
    let is_used = is_used && !value.is_none();
    if is_used {
        if !is_same_temp(&temp, &value) {
            branch.push(create::assignment(temp.clone(), AssignmentOperator::Assign, value));
        }
    } else if !can_discard(&get_effects(&value)) {
        // a macro can leave effects inside a non-call expression
        branch.push_list(wrap_expression_statement(value));
    }
    prereqs.push(create::if_stmt(nil_check(temp.clone(), can_be_false), branch.statements, ElseBody::default()));
    if is_used { temp } else { Expr::None }
}

/// `transformOptionalChain`
pub fn transform_optional_chain(state: &mut TransformState<'_>, prereqs: &mut Prereqs, node: P<Node>) -> Expr {
    let (chain, expression) = flatten_optional_chain(node);
    // rbxts-rs: the call plugins that asked for it may claim the chain's outermost call, after a `?.`, in place of
    // the whole chain (`Interest::calls_chain_outer`)
    if let Some(value) = crate::plugins::dispatch::claim_chain_outer(state, prereqs, &chain) {
        return value;
    }
    // rbxts-rs: plugins may claim a link before anything of the chain is compiled (docs/design.md, "Plugins"): the
    // expression hooks any link before the first `?.`, the call plugins the chain's first call
    if let Some((index, value)) = crate::plugins::dispatch::claim_chain_lazy(state, prereqs, &chain) {
        let value = finish_super_call(state, prereqs, &chain[index - 1], value);
        return transform_links(state, prereqs, &chain, value, index);
    }
    let base = transform_expression(state, prereqs, expression);
    transform_links(state, prereqs, &chain, base, 0)
}
