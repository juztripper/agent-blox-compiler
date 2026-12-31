//! rbxts-rs: a `function` in an object, `{ add: function (n: number) { … } }`, takes a `self`, and so whoever imports it
//! calls `o:add(1)` (`util/is_method.rs`). TypeScript declares it as the property `add: (n: number) => number`, a function
//! without `self`: with roblox-ts, another project or the users of a package call `o.add(1)`, and every argument moves
//! by one. Here the declaration says `add(n: number): number`.
//!
//! The declaration's text and the types of its source are walked side by side: object types, what functions return,
//! and the type arguments of arrays, tuples and references. A type that cannot be followed stays as it is.

use tsrs_ast::{Kind, ModifierFlags, Node, SourceFile, Symbol, SymbolFlags};
use tsrs_checker::{Checker, ObjectFlags, SignatureKind, Type, TypeFlags};
use tsrs_core::P;

use super::transform_paths::Rewrite;
use crate::util::traversal::{has_syntactic_modifier, skip_upwards};

/// The rewrites of the declaration `file`, which was emitted for `source`.
pub fn rewrites(checker: &mut Checker, file: P<SourceFile>, source: P<SourceFile>) -> Vec<Rewrite> {
    let mut walk = Walk { checker, text: file.get().text(), rewrites: Vec::new() };
    walk.statements(file.get().statements.nodes(), source.as_node());
    walk.rewrites
}

struct Walk<'a> {
    checker: &'a mut Checker,
    /// The declaration's text.
    text: &'a str,
    rewrites: Vec<Rewrite>,
}

fn start(text: &str, node: P<Node>) -> u32 {
    tsrs_scanner::skip_trivia(text, node.pos().expect_source("a parsed node"))
}

fn end(node: P<Node>) -> u32 {
    node.end().expect_source("a parsed node")
}

impl Walk<'_> {
    /// The statements of the file or a namespace, whose names `scope` has.
    fn statements(&mut self, statements: &[P<Node>], scope: P<Node>) {
        for &statement in statements {
            match statement.kind() {
                Kind::VariableStatement => {
                    let list = statement.as_variable_statement().declaration_list;
                    for &variable in list.as_variable_declaration_list().declarations.nodes() {
                        if let (Some(type_node), Some(t)) = (variable.type_node(), self.type_of(variable, scope)) {
                            self.follow(type_node, t);
                        }
                    }
                }
                Kind::FunctionDeclaration => {
                    if let (Some(type_node), Some(t)) = (statement.type_node(), self.type_of(statement, scope)) {
                        self.follow_result(type_node, t);
                    }
                }
                Kind::ClassDeclaration => {
                    let Some(symbol) = self.symbol_of(statement, scope) else { continue };
                    let instance = self.checker.get_declared_type_of_symbol_exported(symbol);
                    let class = self.checker.get_type_of_symbol_exported(symbol);
                    for &member in statement.members() {
                        let is_static = has_syntactic_modifier(member, ModifierFlags::Static);
                        self.member(member, if is_static { class } else { instance });
                    }
                }
                Kind::ModuleDeclaration => {
                    let Some(symbol) = self.symbol_of(statement, scope) else { continue };
                    let namespace = symbol.declarations().iter().copied().find(|d| d.kind() == Kind::ModuleDeclaration);
                    if let (Some(body), Some(namespace)) = (statement.body(), namespace)
                        && body.kind() == Kind::ModuleBlock
                        && let Some(scope) = namespace.body()
                    {
                        self.statements(body.statements(), scope);
                    }
                }
                _ => {}
            }
        }
    }

    fn symbol_of(&mut self, declaration: P<Node>, scope: P<Node>) -> Option<P<Symbol>> {
        let name = declaration.name().filter(|name| name.kind() == Kind::Identifier)?.text();
        let symbol = self.checker.resolve_name_exported(name, scope, SymbolFlags::Value, true);
        if symbol.is_none() && name == "_default" {
            // the constant that `export default { … }` is declared as
            return scope.symbol()?.exports()?.lookup(tsrs_ast::INTERNAL_SYMBOL_NAME_DEFAULT);
        }
        symbol
    }

    fn type_of(&mut self, declaration: P<Node>, scope: P<Node>) -> Option<P<Type>> {
        let symbol = self.symbol_of(declaration, scope)?;
        Some(self.checker.get_type_of_symbol_exported(symbol))
    }

    /// `type_node` declares what the function `t` returns.
    fn follow_result(&mut self, type_node: P<Node>, t: P<Type>) {
        if let &[signature] = self.checker.get_signatures_of_type_exported(t, SignatureKind::Call) {
            let result = self.checker.get_return_type_of_signature_exported(signature);
            self.follow(type_node, result);
        }
    }

    /// `type_node` declares `t`.
    fn follow(&mut self, type_node: P<Node>, t: P<Type>) {
        let t = self.checker.get_non_nullable_type(t);
        match type_node.kind() {
            Kind::TypeLiteral => {
                for &member in type_node.members() {
                    self.member(member, t);
                }
            }
            Kind::FunctionType => {
                if let Some(result) = type_node.type_node() {
                    self.follow_result(result, t);
                }
            }
            Kind::ParenthesizedType | Kind::TypeOperator => {
                if let Some(inner) = type_node.type_node() {
                    self.follow(inner, t);
                }
            }
            Kind::UnionType if !t.flags().intersects(TypeFlags::Union) => {
                // `{ … } | undefined`
                for &part in type_node.as_union_type_node().types().nodes() {
                    self.follow(part, t);
                }
            }
            Kind::ArrayType => {
                if let Some(element) = self.checker.get_number_index_type(t) {
                    self.follow(type_node.as_array_type_node().element_type, element);
                }
            }
            Kind::TupleType if t.is_tuple_type() => {
                let elements = self.checker.get_type_arguments_exported(t);
                for (&node, &element) in type_node.elements().iter().zip(elements) {
                    self.follow(node, element);
                }
            }
            Kind::TypeReference => {
                let arguments = match t.alias() {
                    Some(alias) => alias.type_arguments(),
                    None if t.object_flags().intersects(ObjectFlags::Reference) => {
                        self.checker.get_type_arguments_exported(t)
                    }
                    None => return,
                };
                for (&node, &argument) in type_node.type_arguments().iter().zip(arguments) {
                    self.follow(node, argument);
                }
            }
            _ => {}
        }
    }

    /// `member`, of an object type or a class, declares the property of `t` with its name.
    fn member(&mut self, member: P<Node>, t: P<Type>) {
        let Some(name) = member.name() else { return };
        if name.kind() == Kind::ComputedPropertyName {
            return;
        }
        let Some(type_node) = member.type_node() else { return };
        let Some(t) = self.checker.get_type_of_property_of_type_exported(t, name.text()) else { return };
        match member.kind() {
            Kind::MethodSignature | Kind::MethodDeclaration => self.follow_result(type_node, t),
            Kind::PropertySignature => {
                let t = self.checker.get_non_nullable_type(t);
                if type_node.kind() == Kind::FunctionType && self.has_implicit_self(t) {
                    self.declare_as_method(member, name, type_node);
                }
                self.follow(type_node, t);
            }
            _ => self.follow(type_node, t),
        }
    }

    /// Whether `t` is that of a `function` in an object, with a `self` that its type doesn't show.
    fn has_implicit_self(&mut self, t: P<Type>) -> bool {
        let &[signature] = self.checker.get_signatures_of_type_exported(t, SignatureKind::Call) else { return false };
        signature.this_parameter().is_none()
            && signature.declaration().is_some_and(|d| {
                d.kind() == Kind::FunctionExpression
                    && skip_upwards(d).parent().is_some_and(|p| p.kind() == Kind::PropertyAssignment)
            })
    }

    /// `readonly add: (n: number) => number` becomes `add(n: number): number`: a method cannot be `readonly`.
    fn declare_as_method(&mut self, member: P<Node>, name: P<Node>, function: P<Node>) {
        let Some(result) = function.type_node() else { return };
        let (function_start, result_start) = (start(self.text, function), start(self.text, result));
        let between = |from: u32, to: u32| &self.text[from as usize..to as usize];
        let Some(colon) = between(end(name), function_start).find(':') else { return };
        let Some(arrow) = between(function_start, result_start).rfind("=>") else { return };
        let arrow = function_start + between(function_start, function_start + arrow as u32).trim_end().len() as u32;
        let colon = end(name) + colon as u32;
        let rewrites = [
            (start(self.text, member), start(self.text, name), ""),
            (colon, function_start, ""),
            (arrow, result_start, ": "),
        ];
        self.rewrites.extend(
            rewrites.into_iter().filter(|(start, end, _)| start < end).map(|(start, end, text)| Rewrite {
                start,
                end,
                text: text.to_owned(),
            }),
        );
    }
}
