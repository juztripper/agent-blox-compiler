//! `nodes/statements/transformExportDeclaration.ts`

use rbxts_luau::{AssignmentOperator, BinaryOperator, ElseBody, Expr, Stmt, create};
use tsrs_ast::{Kind, Node};
use tsrs_core::P;

use crate::classes::prereqs::{Prereqs, temp_id};
use crate::classes::transform_state::TransformState;
use crate::nodes::statements::transform_import_declaration::check_import_attributes;
use crate::nodes::transform_property_name::transform_property_name;
use crate::shared::diagnostics::warnings;
use crate::util::clean_module_name::clean_module_name;
use crate::util::create_import_expression::create_import_expression;
use crate::util::create_string_from_literal::create_string_from_value;
use crate::util::symbols::{changes_after_load, get_original_symbol_of_node, is_symbol_mutable, is_symbol_of_value};
use crate::util::traversal::{get_ancestor, source_file_of};

fn is_export_specifier_value(state: &mut TransformState<'_>, element: P<Node>) -> bool {
    if element.as_export_specifier().is_type_only {
        return false;
    }

    if state.resolver.is_referenced_alias_declaration(state.checker, element) {
        return true;
    }

    let name = element.as_export_specifier().name;
    if let Some(alias_symbol) = state.checker.get_symbol_at_location_exported(name) {
        let original = state.checker.skip_alias(alias_symbol);
        if is_symbol_of_value(original) {
            return true;
        }
    }

    false
}

pub(crate) fn count_import_exp_uses(state: &mut TransformState<'_>, export_clause: Option<P<Node>>) -> usize {
    match export_clause {
        Some(clause) if clause.kind() == Kind::NamedExports => {
            let mut uses = 0;
            for &element in clause.elements() {
                if is_export_specifier_value(state, element) {
                    uses += 1;
                }
            }
            uses
        }
        _ => 1,
    }
}

/// rbxts-rs: warns if the variable that `name` exports can still change in its module: the exports table gets a copy.
fn warn_if_copied(state: &mut TransformState<'_>, node: P<Node>, name: P<Node>) {
    if let Some(original) = get_original_symbol_of_node(state.checker, name)
        && changes_after_load(state, original)
    {
        state.add_diagnostic(warnings::export_let_copied(node, original.name()));
    }
}

/// rbxts-rs: for `export * from`, the names that the file exports itself and has in its exports table by now. JavaScript
/// keeps those, and roblox-ts overwrites them. (Other names of its own go into the table at the end of the file.)
fn own_exports_of_star(state: &mut TransformState<'_>, node: P<Node>, module_specifier: P<Node>) -> Vec<&'static str> {
    let Some(module_symbol) = get_original_symbol_of_node(state.checker, module_specifier) else { return Vec::new() };
    let file = source_file_of(node);
    let mut names = Vec::new();
    for &star_export in state.get_module_exports(module_symbol).iter() {
        let own =
            file.as_node().symbol().and_then(|s| s.exports().and_then(|exports| exports.lookup(star_export.name())));
        let Some(own) = own else {
            let original = state.checker.skip_alias(star_export);
            if star_export.name() != "default" && changes_after_load(state, original) {
                state.add_diagnostic(warnings::export_let_copied(node, original.name()));
            }
            continue;
        };
        let is_in_table = own.declarations().iter().any(|&d| {
            let from = get_ancestor(d, |n| n.kind() == Kind::ExportDeclaration);
            d.pos() < node.pos() && from.is_some_and(|from| from.as_export_declaration().module_specifier.is_some())
        });
        let original = state.checker.skip_alias(own);
        if (is_in_table || is_symbol_mutable(state, original)) && is_symbol_of_value(original) {
            names.push(own.name());
        }
    }
    names
}

fn transform_export_from(state: &mut TransformState<'_>, node: P<Node>) -> Vec<Stmt> {
    let declaration = node.as_export_declaration();
    let module_specifier = declaration.module_specifier.expect("an export from has a module specifier");
    assert!(module_specifier.kind() == Kind::StringLiteral, "an export's module specifier is a string literal");

    let mut statements = Vec::new();
    let export_clause = declaration.export_clause;

    // detect if we need to push to a new var or not
    let uses = count_import_exp_uses(state, export_clause);
    let import_exp: Expr = if uses == 1 {
        create_import_expression(state, source_file_of(node), module_specifier)
    } else if uses > 1 {
        let specifier_text = module_specifier.text();
        let module_name = specifier_text.rsplit('/').next().unwrap_or(specifier_text);
        let id = temp_id(clean_module_name(module_name));
        let value = create_import_expression(state, source_file_of(node), module_specifier);
        statements.push(create::local(id.clone(), Some(value)));
        Expr::TemporaryIdentifier(id)
    } else {
        return statements;
    };

    let module_id: Expr = state.get_module_id_from_node(node).into();
    match export_clause {
        Some(clause) if clause.kind() == Kind::NamedExports => {
            // export { a, b, c } from "./module";
            for &element in clause.elements() {
                if is_export_specifier_value(state, element) {
                    let specifier = element.as_export_specifier();
                    let mut name_prereqs = Prereqs::new();
                    let export_name = transform_property_name(state, &mut name_prereqs, specifier.name);
                    let import_name = transform_property_name(
                        state,
                        &mut name_prereqs,
                        specifier.property_name.unwrap_or(specifier.name),
                    );
                    statements.extend(name_prereqs.statements);
                    warn_if_copied(state, element, specifier.name);
                    statements.push(create::assignment(
                        create::computed_index(module_id.clone(), export_name),
                        AssignmentOperator::Assign,
                        create::computed_index(import_exp.clone(), import_name),
                    ));
                }
            }
        }
        Some(clause) => {
            // export * as foo from "./module";
            let mut name_prereqs = Prereqs::new();
            let name = transform_property_name(state, &mut name_prereqs, clause.as_namespace_export().name());
            statements.extend(name_prereqs.statements);
            statements.push(create::assignment(
                create::computed_index(module_id, name),
                AssignmentOperator::Assign,
                import_exp,
            ));
        }
        None => {
            // export * from "./module";
            let own_names = own_exports_of_star(state, node, module_specifier);
            let key_id = temp_id("k");
            let value_id = temp_id("v");
            let mut body = vec![create::assignment(
                create::computed_index(module_id, Expr::TemporaryIdentifier(key_id.clone())),
                AssignmentOperator::Assign,
                Expr::TemporaryIdentifier(value_id.clone()),
            )];
            let is_other = own_names
                .into_iter()
                .map(|name| create::binary(key_id.clone().into(), BinaryOperator::Ne, create_string_from_value(name)))
                .reduce(|a, b| create::binary(a, BinaryOperator::And, b));
            if let Some(is_other) = is_other {
                body = vec![create::if_stmt(is_other, body, ElseBody::default())];
            }
            statements.push(create::for_in(
                vec![key_id.into(), value_id.into()],
                // importExp may be `nil` in .d.ts files, so default to `{}`; boolean `or` is safe, because
                // importExp can only be a table if not `nil`
                create::binary(import_exp, BinaryOperator::Or, create::map(Vec::new())),
                body,
            ));
        }
    }

    state.has_export_from = true;

    statements
}

/// `transformExportDeclaration`
pub fn transform_export_declaration(state: &mut TransformState<'_>, node: P<Node>) -> Vec<Stmt> {
    let declaration = node.as_export_declaration();
    if declaration.is_type_only {
        return Vec::new();
    }
    if let Some(module_specifier) = declaration.module_specifier {
        check_import_attributes(state, declaration.attributes(), module_specifier);
        return transform_export_from(state, node);
    }
    Vec::new()
}
