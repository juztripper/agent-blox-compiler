//! rbxts-rs: where function declarations go. JavaScript has all functions of a block ready when the block starts, so
//! `main()` may stand above `function main() {}`, and a helper below a `return`. A Luau function exists once the
//! statement that makes it has run. roblox-ts declares only the name early (`local main`), which is enough for a
//! function that is called later, and calls `nil` otherwise.
//!
//! A function declaration that a statement above it may call, or whose value that statement reads, is therefore lowered
//! before that statement, after the functions that it uses itself. The rest of the lowering sees the block as if it had
//! been written in this order ([`TransformState::statements_in_order`]), so a variable that a moved function uses is
//! declared before it (`check_identifier_hoist`).
//!
//! Functions that nothing can call before their declaration stay where they are: only functions and classes above them
//! mention them, and no statement in between runs code that reaches those.
//!
//! An import moves before the first code that mentions it, functions included, because JavaScript loads all imports of a
//! file first. So nothing has to declare the names of an import early, which would be copies of what the module exports.

use std::rc::Rc;

use rustc_hash::{FxHashMap, FxHashSet};
use tsrs_ast::{Kind, Node, SymbolFlags};
use tsrs_core::P;

use crate::classes::transform_state::TransformState;
use crate::util::get_declared_variables::get_declared_variables;

/// A function declaration that becomes Luau: not an overload, not `declare`.
fn is_function_with_body(statement: P<Node>) -> bool {
    statement.kind() == Kind::FunctionDeclaration && statement.body().is_some()
}

fn is_import(statement: P<Node>) -> bool {
    statement.kind() == Kind::ImportDeclaration
}

/// JavaScript is done with the statement before the block starts.
fn is_ready_first(statement: P<Node>) -> bool {
    is_function_with_body(statement) || is_import(statement)
}

/// The names that an import declares: `import a, { b as c } from`, `import * as d from`.
fn imported_names(statement: P<Node>) -> Vec<P<Node>> {
    let Some(clause) = statement.as_import_declaration().import_clause else { return Vec::new() };
    let clause = clause.as_import_clause();
    let mut names = Vec::from_iter(clause.name);
    match clause.named_bindings {
        Some(all) if all.kind() == Kind::NamespaceImport => names.push(all.as_namespace_import().name()),
        Some(some) => names.extend(some.elements().iter().filter_map(|element| element.name())),
        None => {}
    }
    names
}

/// The names a statement declares in its block.
pub fn declared_names(statement: P<Node>) -> Vec<P<Node>> {
    match statement.kind() {
        Kind::ImportDeclaration => imported_names(statement),
        Kind::VariableStatement => get_declared_variables(statement.as_variable_statement().declaration_list),
        Kind::FunctionDeclaration | Kind::ClassDeclaration | Kind::EnumDeclaration | Kind::ModuleDeclaration => {
            statement.name().filter(|name| name.kind() == Kind::Identifier).into_iter().collect()
        }
        _ => Vec::new(),
    }
}

/// The statements of one scope and the names that they declare.
struct Scope {
    statements: Vec<P<Node>>,
    /// Per name, the statements that declare it: several for the overloads of a function.
    declared: FxHashMap<&'static str, Vec<usize>>,
}

/// What a piece of code uses of the statements of a [`Scope`], by index.
#[derive(Default)]
struct Uses {
    /// Read while the code runs.
    now: Vec<usize>,
    /// Read by the functions in it, when they are called.
    later: Vec<usize>,
    /// The code may call functions, or let others call them.
    runs_functions: bool,
}

impl Scope {
    fn new(statements: Vec<P<Node>>) -> Scope {
        let mut declared: FxHashMap<&'static str, Vec<usize>> = FxHashMap::default();
        for (i, &statement) in statements.iter().enumerate() {
            for name in declared_names(statement) {
                declared.entry(name.text()).or_default().push(i);
            }
        }
        Scope { statements, declared }
    }

    /// The statement that declares what the identifier refers to.
    fn declaration_of(&self, state: &mut TransformState<'_>, identifier: P<Node>) -> Option<usize> {
        let candidates = self.declared.get(identifier.text())?;
        let symbol = state.checker.resolve_name_exported(identifier.text(), identifier, SymbolFlags::Value, false)?;
        let is_declared_in = |statement: P<Node>| {
            symbol.declarations().iter().any(|&d| crate::util::traversal::is_ancestor_of(statement, d))
        };
        // the last one is a function's body, after its overloads
        candidates.iter().rev().copied().find(|&i| is_declared_in(self.statements[i]))
    }

    fn uses_of(&self, state: &mut TransformState<'_>, node: P<Node>) -> Uses {
        let mut uses = Uses::default();
        self.visit(state, node, false, &mut uses);
        uses
    }

    fn visit(&self, state: &mut TransformState<'_>, node: P<Node>, in_function: bool, uses: &mut Uses) {
        // `extends Base` is written as a type, but is a value
        let is_extended_value =
            node.kind() == Kind::ExpressionWithTypeArguments && !tsrs_ast::is_part_of_type_node(node);
        if tsrs_ast::is_type_node(node) && !is_extended_value {
            return;
        }
        let mut in_function = in_function;
        match node.kind() {
            Kind::InterfaceDeclaration
            | Kind::TypeAliasDeclaration
            | Kind::ImportDeclaration
            // `export { main }` is written at the end of the file
            | Kind::ExportDeclaration => return,
            Kind::Identifier => {
                let is_value = tsrs_ast::is_expression_node(node)
                    || node.parent().is_some_and(|p| {
                        p.kind() == Kind::ExportAssignment
                            || p.kind() == Kind::ShorthandPropertyAssignment && p.name() == Some(node)
                    });
                if is_value && let Some(statement) = self.declaration_of(state, node) {
                    let list = if in_function { &mut uses.later } else { &mut uses.now };
                    list.push(statement);
                }
                return;
            }
            // also those of a method or its parameters run with the class
            Kind::Decorator => {
                in_function = false;
                uses.runs_functions = true;
            }
            // the initializer of an instance property runs with the constructor; the name of any member with the class
            Kind::PropertyDeclaration if !tsrs_ast::has_static_modifier(node) => {
                node.for_each_child(&mut |child| {
                    self.visit(state, child, in_function || node.initializer() == Some(child), uses);
                    false
                });
                return;
            }
            Kind::MethodDeclaration => {
                node.for_each_child(&mut |child| {
                    self.visit(state, child, in_function || child.kind() != Kind::ComputedPropertyName, uses);
                    false
                });
                return;
            }
            _ if tsrs_ast::is_function_like(node) => in_function = true,
            _ if !in_function => uses.runs_functions |= may_run_functions(node),
            _ => {}
        }
        node.for_each_child(&mut |child| {
            self.visit(state, child, in_function, uses);
            false
        });
    }
}

/// Whether the node, besides its parts, can call a function, hand one to code that calls it (an assignment, a
/// returned value) or let other threads run. Declarations and plain values can't.
fn may_run_functions(node: P<Node>) -> bool {
    match node.kind() {
        Kind::CallExpression
        | Kind::NewExpression
        | Kind::TaggedTemplateExpression
        | Kind::TemplateExpression
        | Kind::AwaitExpression
        | Kind::YieldExpression
        | Kind::JsxElement
        | Kind::JsxSelfClosingElement
        | Kind::JsxFragment
        // iterators
        | Kind::SpreadElement
        | Kind::ArrayBindingPattern => true,
        Kind::BinaryExpression => tsrs_ast::is_assignment_expression(node, false),
        Kind::VariableStatement
        | Kind::FunctionDeclaration
        | Kind::ClassDeclaration
        | Kind::EnumDeclaration
        | Kind::ModuleDeclaration
        | Kind::ImportEqualsDeclaration
        | Kind::ExportAssignment
        | Kind::EmptyStatement
        | Kind::Block
        | Kind::ModuleBlock => false,
        _ => tsrs_ast::is_statement(node),
    }
}

/// Collects function declarations in an order in which each comes after those that it uses, as far as they don't use
/// each other in a circle.
struct Mover<'a> {
    scope: &'a Scope,
    uses: Vec<Option<Rc<Uses>>>,
    /// Statements that are done: every function that can be reached from them has its place.
    visited: FxHashSet<usize>,
}

impl<'a> Mover<'a> {
    fn new(scope: &'a Scope) -> Mover<'a> {
        Mover { scope, uses: scope.statements.iter().map(|_| None).collect(), visited: FxHashSet::default() }
    }

    fn uses_of(&mut self, state: &mut TransformState<'_>, statement: usize) -> Rc<Uses> {
        if self.uses[statement].is_none() {
            self.uses[statement] = Some(Rc::new(self.scope.uses_of(state, self.scope.statements[statement])));
        }
        self.uses[statement].clone().expect("the uses were just found")
    }

    /// Calls `place` for the functions and imports that code which uses `statement` can reach. Also through a variable
    /// that has no value yet: that moves a function earlier than needed, which changes nothing, and lets each statement
    /// be visited once.
    fn reach(&mut self, state: &mut TransformState<'_>, statement: usize, place: &mut dyn FnMut(usize)) {
        if !self.visited.insert(statement) {
            return;
        }
        let uses = self.uses_of(state, statement);
        for &used in uses.now.iter().chain(&uses.later) {
            self.reach(state, used, place);
        }
        if is_ready_first(self.scope.statements[statement]) {
            place(statement);
        }
    }

    /// The function at `index` with its overloads, whose comments it keeps, or the import there.
    fn with_overloads(&self, index: usize) -> impl Iterator<Item = P<Node>> + use<'a> {
        let statements = &self.scope.statements;
        let function = statements[index];
        let is_overload = |s: P<Node>| {
            s.kind() == Kind::FunctionDeclaration
                && function.kind() == Kind::FunctionDeclaration
                && s.body().is_none()
                && s.name().map(|n| n.text()) == function.name().map(|n| n.text())
        };
        let first = (0..index).rev().take_while(|&i| is_overload(statements[i])).last().unwrap_or(index);
        statements[first..=index].iter().copied()
    }
}

/// Finds the order in which the statements of `block` are lowered, once, and records it if it isn't the written one.
pub fn order_functions(state: &mut TransformState<'_>, block: P<Node>) {
    if state.statement_orders.contains_key(&block) {
        return;
    }
    let statements = block.statements();
    let Some(last) = statements.iter().rposition(|&s| is_ready_first(s)) else { return };
    let last_import = statements.iter().rposition(|&s| is_import(s)).unwrap_or(0);
    // imports, then functions, and only then other code are the usual case
    let is_type = |s: P<Node>| matches!(s.kind(), Kind::InterfaceDeclaration | Kind::TypeAliasDeclaration);
    if statements[..last_import].iter().all(|&s| is_import(s) || is_type(s))
        && statements[last_import..last]
            .iter()
            .all(|&s| is_import(s) || is_type(s) || s.kind() == Kind::FunctionDeclaration)
    {
        return;
    }

    let scope = Scope::new(statements.to_vec());
    let mut mover = Mover::new(&scope);
    let mut order: Vec<P<Node>> = Vec::with_capacity(statements.len());
    let mut moved: FxHashSet<P<Node>> = FxHashSet::default();
    for (i, &statement) in statements.iter().enumerate() {
        if moved.contains(&statement) {
            continue;
        }
        let mut needed = Vec::new();
        if i < last_import {
            let uses = mover.uses_of(state, i);
            needed.extend(uses.now.iter().chain(&uses.later).copied().filter(|&used| is_import(statements[used])));
        }
        if i < last && statement.kind() != Kind::FunctionDeclaration {
            let uses = mover.uses_of(state, i);
            let mut place = |statement: usize| needed.push(statement);
            for &used in &uses.now {
                if uses.runs_functions || is_ready_first(statements[used]) {
                    mover.reach(state, used, &mut place);
                }
            }
            if uses.runs_functions {
                for &used in &uses.later {
                    mover.reach(state, used, &mut place);
                }
            }
        }
        // modules load in the order of their imports
        let last_needed_import = needed.iter().copied().filter(|&n| is_import(statements[n])).max().unwrap_or(0);
        let imports = (i + 1..=last_needed_import).filter(|&n| is_import(statements[n]));
        for below in imports.chain(needed.iter().copied().filter(|&n| n > i)) {
            for part in mover.with_overloads(below) {
                if moved.insert(part) {
                    order.push(part);
                }
            }
        }
        order.push(statement);
    }
    if !moved.is_empty() {
        state.statement_orders.insert(block, order);
    }
}

/// The function declarations of a switch that code outside of their clause uses. A switch is one scope in JavaScript,
/// but each clause is a block in Luau, so these are lowered before the first clause. They are recorded as the order of
/// the case block, and their clauses lower the rest.
pub fn order_case_functions(state: &mut TransformState<'_>, case_block: P<Node>) -> Vec<P<Node>> {
    let clauses = case_block.as_case_block().clauses.nodes();
    let statements: Vec<P<Node>> = clauses.iter().flat_map(|clause| clause.statements().iter().copied()).collect();
    if clauses.len() < 2 || !statements.iter().any(|&s| is_function_with_body(s)) {
        return Vec::new();
    }

    let scope = Scope::new(statements);
    let mut mover = Mover::new(&scope);
    let mut functions = Vec::new();
    let mut index = 0;
    for &clause in clauses {
        let own = index..index + clause.statements().len();
        let mut used = Vec::new();
        if clause.kind() == Kind::CaseClause {
            let uses = scope.uses_of(state, clause.expression().expect("a case clause has an expression"));
            used.extend(uses.now.iter().chain(&uses.later).copied());
        }
        for statement in own.clone() {
            let uses = mover.uses_of(state, statement);
            used.extend(uses.now.iter().chain(&uses.later).copied().filter(|used| !own.contains(used)));
        }
        for used in used {
            if is_function_with_body(scope.statements[used]) {
                mover.reach(state, used, &mut |function| functions.push(function));
            }
        }
        index = own.end;
    }

    let order: Vec<P<Node>> = functions.into_iter().flat_map(|function| mover.with_overloads(function)).collect();
    if !order.is_empty() {
        for &clause in clauses {
            order_functions(state, clause);
            let mut rest = state.statements_in_order(clause).to_vec();
            rest.retain(|s| !order.contains(s));
            state.statement_orders.insert(clause, rest);
        }
        state.statement_orders.insert(case_block, order.clone());
    }
    order
}
