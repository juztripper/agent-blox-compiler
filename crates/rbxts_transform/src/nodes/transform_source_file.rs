//! `nodes/transformSourceFile.ts`: a whole file, with its exports, header and runtime library import.

use rbxts_luau::{AssignmentOperator, Expr, Stmt, create, globals};
use rbxts_project::{RbxType, nodepath};
use rustc_hash::FxHashSet;
use tsrs_ast::{Kind, Node, SourceFile, Symbol};
use tsrs_core::P;

use crate::classes::prereqs::as_any_identifier;
use crate::classes::transform_state::TransformState;
use crate::nodes::statements::transform_export_declaration::count_import_exp_uses;
use crate::nodes::transform_property_name::property_name_key;
use crate::nodes::transform_statement_list::transform_statement_list;
use crate::shared::diagnostics::{errors, warnings};
use crate::util::luau_directives::{check_directives, is_directive};
use crate::util::native_functions::find_native_functions;
use crate::util::parameter_types::check_parameter_types;
use crate::util::symbols::{
    changes_after_load, get_original_symbol_of_node, is_symbol_mutable, is_symbol_of_value, local_identifier,
};
use crate::util::traversal::{get_ancestor, get_module_ancestor, has_declare_modifier};

fn get_export_declarations(export_symbol: P<Symbol>) -> &'static [P<Node>] {
    let declarations = export_symbol.declarations();
    assert!(!declarations.is_empty(), "an export has declarations");
    declarations
}

fn get_export_pair(state: &mut TransformState<'_>, export_symbol: P<Symbol>) -> (Expr, Expr) {
    let declaration = get_export_declarations(export_symbol)[0];
    if declaration.kind() == Kind::ExportSpecifier {
        let specifier = declaration.as_export_specifier();
        let export_name = specifier.property_name.unwrap_or(specifier.name);
        // the name is only a string literal for re-exports, which handleExports filters out
        assert!(export_name.kind() == Kind::Identifier, "a local export names an identifier");
        let name = property_name_key(specifier.name);
        // the variable rather than the export, because it can have another name in the output (`local_identifier`)
        let variable = state.checker.get_export_specifier_local_target_symbol(declaration);
        let variable = variable.expect("a local export names a variable");
        (name, local_identifier(state, variable, export_name.text()))
    } else {
        let mut name = export_symbol.name();
        if export_symbol.name() == "default"
            && matches!(declaration.kind(), Kind::FunctionDeclaration | Kind::ClassDeclaration)
            && let Some(declaration_name) = declaration.name()
        {
            name = declaration_name.text();
        }
        // rbxts-rs: an export named by a string (`export { x as "a\b" }`) has its decoded value as its name
        let key = crate::util::create_string_from_literal::create_string_from_value(export_symbol.name());
        (key, local_identifier(state, export_symbol, name))
    }
}

fn is_export_symbol_from_export_from(export_symbol: P<Symbol>) -> bool {
    get_export_declarations(export_symbol).iter().any(|&specifier| {
        specifier.kind() == Kind::ExportSpecifier
            && specifier.parent().and_then(|p| p.parent()).is_some_and(|export_dec| {
                export_dec.kind() == Kind::ExportDeclaration
                    && export_dec.as_export_declaration().module_specifier.is_some()
            })
    })
}

fn get_ignored_export_symbols(state: &mut TransformState<'_>, source_file: P<SourceFile>) -> FxHashSet<P<Symbol>> {
    let mut ignored = FxHashSet::default();
    for &statement in source_file.get().statements.nodes() {
        if statement.kind() != Kind::ExportDeclaration {
            continue;
        }
        let declaration = statement.as_export_declaration();
        let Some(module_specifier) = declaration.module_specifier else { continue };
        match declaration.export_clause {
            None => {
                // export * from "./module";
                if let Some(module_symbol) = get_original_symbol_of_node(state.checker, module_specifier) {
                    ignored.extend(state.get_module_exports(module_symbol).iter().copied());
                }
            }
            Some(clause) if clause.kind() == Kind::NamespaceExport => {
                // export * as id from "./module";
                let id_symbol = state
                    .checker
                    .get_symbol_at_location_exported(clause.as_namespace_export().name())
                    .expect("a namespace export has a symbol");
                ignored.insert(id_symbol);
            }
            Some(_) => {}
        }
    }
    ignored
}

/// Ignores exports in the form of `export declare const x: T;`, but keeps `declare const x: T; export { x };`, as
/// TypeScript does.
fn is_export_symbol_only_from_declare(export_symbol: P<Symbol>) -> bool {
    get_export_declarations(export_symbol).iter().all(|&declaration| {
        let statement = get_ancestor(declaration, tsrs_ast::is_statement).expect("a declaration is in a statement");
        assert!(tsrs_ast::can_have_modifiers(statement), "an exported statement can have modifiers");
        has_declare_modifier(statement)
    })
}

/// Whether the variable is a top-level one of the file, whose uses are its property of the file's exports.
fn is_declared_in_file(symbol: P<Symbol>, source_file: P<SourceFile>) -> bool {
    symbol.value_declaration().is_some_and(|d| get_module_ancestor(d) == source_file.as_node())
}

/// `handleExports`: the export table at the end of the file.
fn handle_exports(
    state: &mut TransformState<'_>,
    source_file: P<SourceFile>,
    symbol: P<Symbol>,
    statements: &mut Vec<Stmt>,
) -> bool {
    let ignored_export_symbols = get_ignored_export_symbols(state, source_file);

    let mut must_push_exports = state.has_export_from;
    let mut export_pairs: Vec<(Expr, Expr)> = Vec::new();
    let file_statements = source_file.get().statements.nodes();
    // even an erased `export =` replaces the module's named exports
    let has_export_equals =
        file_statements.iter().any(|s| s.kind() == Kind::ExportAssignment && s.as_export_assignment().is_export_equals);
    if !has_export_equals {
        for &export_symbol in state.get_module_exports(symbol).iter() {
            if ignored_export_symbols.contains(&export_symbol) {
                continue;
            }

            // export { default as x } from "./module";
            if is_export_symbol_from_export_from(export_symbol) {
                continue;
            }

            let original_symbol = state.checker.skip_alias(export_symbol);

            // only export values
            if !is_symbol_of_value(original_symbol) {
                continue;
            }

            // handled in transformIdentifier
            // rbxts-rs: only under one name (`get_module_exports_alias_map`) and in the module that declares the
            // variable. roblox-ts leaves the other exports out
            if is_symbol_mutable(state, original_symbol) && is_declared_in_file(original_symbol, source_file) {
                must_push_exports = true;
                let access = state.get_module_id_property_access(original_symbol);
                let access = access.expect("an exported variable has a property");
                let (key, _) = get_export_pair(state, export_symbol);
                if matches!(&access, Expr::ComputedIndex(index) if index.index == key) {
                    continue;
                }
                if changes_after_load(state, original_symbol) {
                    let name = get_export_declarations(export_symbol)[0];
                    state.add_diagnostic(errors::no_export_let_twice(name));
                }
                export_pairs.push((key, access));
                continue;
            }

            // ignore exports in the form of `export declare const x: T;`
            if is_export_symbol_only_from_declare(export_symbol) {
                continue;
            }

            // an import that is exported again
            if changes_after_load(state, original_symbol) {
                let name = get_export_declarations(export_symbol)[0];
                state.add_diagnostic(warnings::export_let_copied(name, original_symbol.name()));
            }

            export_pairs.push(get_export_pair(state, export_symbol));
        }
    }

    if state.has_export_equals {
        // the local exports variable is created in transformExportAssignment
        let final_statement = file_statements.last().copied();
        let ends_with_export_equals = final_statement
            .is_some_and(|s| s.kind() == Kind::ExportAssignment && s.as_export_assignment().is_export_equals);
        if !ends_with_export_equals {
            statements.push(create::return_stmt(globals::exports()));
        }
        false
    } else if must_push_exports {
        // with an export let or export from, `local exports = {}` goes at the top of the file
        statements.insert(0, create::local(as_any_identifier(globals::exports()), Some(create::map(Vec::new()))));
        for (export_key, export_id) in export_pairs {
            statements.push(create::assignment(
                create::computed_index(globals::exports(), export_key),
                AssignmentOperator::Assign,
                export_id,
            ));
        }
        statements.push(create::return_stmt(globals::exports()));
        true
    } else {
        if !export_pairs.is_empty() {
            // only regular exports: return a table at the bottom of the file
            statements.push(create::return_stmt(create::map(export_pairs)));
        }
        false
    }
}

fn last_non_comment_statement(statements: &[Stmt]) -> Option<&Stmt> {
    statements.iter().rev().find(|s| !s.is_comment())
}

/// The path of a source as the first line of its output says it: from the project's folder, with `/` on every system, and
/// always one line.
fn source_name(project: &str, file: &str) -> String {
    let relative = nodepath::relative(project, file);
    // on another drive of Windows
    let name = if nodepath::is_absolute(&relative) { nodepath::basename(file) } else { &relative };
    let name = if std::path::MAIN_SEPARATOR == '\\' { name.replace('\\', "/") } else { name.to_owned() };
    name.chars().map(|c| if c.is_control() || matches!(c, '\u{2028}' | '\u{2029}') { '?' } else { c }).collect()
}

/// `transformSourceFile`: the file's Luau statements.
pub fn transform_source_file(state: &mut TransformState<'_>, node: P<SourceFile>) -> Vec<Stmt> {
    let symbol = state.checker.get_symbol_at_location_exported(node.as_node()).expect("a module file has a symbol");
    state.set_module_id_by_symbol(symbol, as_any_identifier(globals::exports()));

    // the statements of the source file
    let file_node = node.as_node();
    find_native_functions(state);
    crate::plugins::dispatch::begin_file(state);
    let live = crate::plugins::live::push(state, crate::plugins::live::LiveFrame::main);
    let mut statements = transform_statement_list(state, Some(file_node), node.get().statements.nodes());
    crate::plugins::live::pop(state, live);
    // rbxts-rs: plugin end_file, import elision decided on the whole file, plugin imports and header
    // (docs/design.md, "Plugins")
    crate::plugins::dispatch::end_file(state, &mut statements);

    if handle_exports(state, node, symbol, &mut statements) {
        // (`local exports = {}` went first)
        crate::plugins::dispatch::note_front_insert(state, 0, 1);
    }

    // module scripts must `return nil` if they do not export any values
    let ends_with_return = last_non_comment_statement(&statements).is_some_and(|s| matches!(s, Stmt::Return(_)));
    if !ends_with_return {
        let output_path = state.services.path_translator.get_output_path(node.get().file_name());
        if state.services.rojo_resolver.get_rbx_type_from_file_path(&output_path) == RbxType::ModuleScript {
            statements.push(create::return_stmt(Expr::Nil));
        }
    }

    let mut header_statements = Vec::new();

    // rbxts-rs: where the file comes from, instead of roblox-ts's version
    if !state.services.data.options.no_compiler_header {
        let source = source_name(&state.services.data.project_path, node.get().file_name());
        header_statements.push(create::comment(format!(" Compiled from {source}")));
    }

    // the runtime library, if it is used
    if state.uses_runtime_lib {
        header_statements.push(state.create_runtime_lib_import(node));
    }

    // Luau directive comments like --!strict go before the header
    // rbxts-rs: each one that leads the file, also after a licence or another comment. Luau ignores a directive below
    // the first code, which `local TS` in the header is
    let leading = statements.iter().take_while(|s| s.is_comment()).count();
    check_directives(state, &statements[..leading]);
    let (directives, comments): (Vec<Stmt>, Vec<Stmt>) = statements.drain(..leading).partition(is_directive);

    crate::plugins::dispatch::note_front_insert(state, directives.len(), header_statements.len());
    statements.splice(0..0, directives.into_iter().chain(header_statements).chain(comments));

    // rbxts-rs: Luau's limits, once the file is written as text
    crate::plugins::spill::check_main_chunk(state, &mut statements);
    check_parameter_types(state, &mut statements);

    statements
}

/// rbxts-rs: whether the file's main chunk will start with `local exports = {}` ([`handle_exports`]), foreseen before
/// the file is lowered, for plugins (`live_before_statement`): not with `export =`, else when it re-exports from a
/// module (`export … from`) or exports a mutable variable (`export let`).
pub(crate) fn has_exports_table(state: &mut TransformState<'_>) -> bool {
    let source_file = state.source_file;
    let file_statements = source_file.get().statements.nodes();
    if file_statements.iter().any(|s| s.kind() == Kind::ExportAssignment && s.as_export_assignment().is_export_equals) {
        return false;
    }
    // `transform_export_from`: a re-export with a value to take
    let exports_from = file_statements.iter().any(|&s| {
        s.kind() == Kind::ExportDeclaration
            && !s.as_export_declaration().is_type_only
            && s.as_export_declaration().module_specifier.is_some()
            && count_import_exp_uses(state, s.as_export_declaration().export_clause) > 0
    });
    if state.has_export_from || exports_from {
        return true;
    }
    let Some(symbol) = state.checker.get_symbol_at_location_exported(source_file.as_node()) else { return false };
    let ignored = get_ignored_export_symbols(state, source_file);
    for &export_symbol in state.get_module_exports(symbol).iter() {
        if ignored.contains(&export_symbol) || is_export_symbol_from_export_from(export_symbol) {
            continue;
        }
        let original_symbol = state.checker.skip_alias(export_symbol);
        if is_symbol_of_value(original_symbol) && is_symbol_mutable(state, original_symbol) {
            return true;
        }
    }
    false
}

#[cfg(test)]
mod tests {
    use super::source_name;

    #[test]
    fn the_first_line_names_the_source_from_the_project() {
        let root = if cfg!(windows) { "C:/work" } else { "/work" };
        let name = |file: &str| source_name(&format!("{root}/game"), &format!("{root}/{file}"));
        assert_eq!(name("game/src/shop/shop-screen.tsx"), "src/shop/shop-screen.tsx");
        assert_eq!(name("shared/a b.ts"), "../shared/a b.ts");
        // always one line
        assert_eq!(name("game/src/two\nlines.ts"), "src/two?lines.ts");
        if cfg!(windows) {
            // nothing of the machine on another drive
            assert_eq!(source_name("C:/work/game", "D:/me/src/a.ts"), "a.ts");
        }
    }
}
