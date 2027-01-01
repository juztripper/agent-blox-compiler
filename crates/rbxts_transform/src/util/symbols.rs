//! Small symbol and node predicates, one per roblox-ts file: `isSymbolMutable.ts`, `isSymbolOfValue.ts`,
//! `getOriginalSymbolOfNode.ts`, `validateIdentifier.ts`, `getExtendsNode.ts`, `isUsedAsStatement.ts`,
//! `getStatements.ts`, and `typeGuards.ts`.

use rbxts_luau::{Expr, TemporaryIdentifier, create};
use tsrs_ast::{Kind, Node, NodeFlags, Symbol, SymbolFlags};
use tsrs_checker::Checker;
use tsrs_core::P;

use crate::classes::prereqs::temp_id;
use crate::classes::transform_state::TransformState;
use crate::util::evaluation::bindings::get_binding_usage;
use crate::util::traversal::{get_ancestor, skip_upwards, source_file_of};

/// `isSymbolMutable`: a parameter or a `let` variable.
pub fn is_symbol_mutable(state: &mut TransformState<'_>, id_symbol: P<Symbol>) -> bool {
    if let Some(&cached) = state.multi_transform_state.is_defined_as_let_cache.get(&id_symbol) {
        return cached;
    }
    let mut result = false;
    if let Some(declaration) = id_symbol.value_declaration() {
        if declaration.kind() == Kind::Parameter {
            result = true;
        } else if let Some(list) = get_ancestor(declaration, |n| n.kind() == Kind::VariableDeclarationList) {
            result = list.flags().intersects(NodeFlags::Let);
        }
    }
    state.multi_transform_state.is_defined_as_let_cache.insert(id_symbol, result);
    result
}

/// rbxts-rs: whether an exported variable can change after its module has loaded, so that an importer has to read it
/// from the module each time.
pub fn changes_after_load(state: &mut TransformState<'_>, symbol: P<Symbol>) -> bool {
    is_symbol_mutable(state, symbol)
        && symbol.value_declaration().is_some_and(|declaration| {
            // a declaration file doesn't show the assignments
            declaration.flags().intersects(NodeFlags::Ambient)
                || get_binding_usage(state, source_file_of(declaration)).written_by_closure.contains(&symbol)
        })
}

/// `isSymbolOfValue`: a value at runtime (not a type, not a const enum).
pub fn is_symbol_of_value(symbol: P<Symbol>) -> bool {
    symbol.flags().intersects(SymbolFlags::Value) && !symbol.flags().intersects(SymbolFlags::ConstEnum)
}

/// `getOriginalSymbolOfNode`: the node's symbol with aliases skipped.
pub fn get_original_symbol_of_node(checker: &mut Checker, node: P<Node>) -> Option<P<Symbol>> {
    let symbol = checker.get_symbol_at_location_exported(node)?;
    Some(checker.skip_alias(symbol))
}

/// rbxts-rs: a local of this name would not be valid Luau, or would hide a global that the compiled code uses.
pub fn is_usable_identifier(name: &str) -> bool {
    // roblox-ts writes `tonumber` too, but does not reserve it
    rbxts_luau::is_valid_identifier(name) && !rbxts_luau::is_reserved_identifier(name) && name != "tonumber"
}

/// Whether `declaration` makes a variable in the Luau of its file, which can therefore have any name there. A
/// `declare`d one exists at run time under the name it has.
fn declares_local(declaration: P<Node>) -> bool {
    matches!(
        declaration.kind(),
        Kind::VariableDeclaration
            | Kind::BindingElement
            | Kind::Parameter
            | Kind::FunctionDeclaration
            | Kind::FunctionExpression
            | Kind::ClassDeclaration
            | Kind::ClassExpression
            | Kind::EnumDeclaration
            | Kind::ModuleDeclaration
            | Kind::ImportClause
            | Kind::ImportSpecifier
            | Kind::NamespaceImport
            | Kind::ImportEqualsDeclaration
    ) && !declaration.flags().intersects(NodeFlags::Ambient)
}

/// The variable of `symbol`, which is called `name`, in the output: an identifier, but for an import that is read from
/// its module (`live_imports`).
pub fn local_identifier(state: &mut TransformState<'_>, symbol: P<Symbol>, name: &str) -> Expr {
    if let Some(access) = state.live_imports.get(&symbol) {
        return access.clone();
    }
    match renamed_identifier(state, symbol, name) {
        Some(id) => Expr::TemporaryIdentifier(id),
        None => create::id(name),
    }
}

/// The temporary that stands for `symbol` in the output, if it isn't called `name` there.
///
/// rbxts-rs: that includes a variable whose name Luau can't have (`end`, `$value`, `größe`) or that would hide a
/// global that the output uses (`type`, `table`, `script`). roblox-ts refuses those names (`validateIdentifier`). Here
/// every variable with such a name is a temporary, whether the file uses the global or not, so that an edit elsewhere
/// doesn't rename it. What others see keeps the name: exports, properties, a class's `tostring`.
fn renamed_identifier(state: &mut TransformState<'_>, symbol: P<Symbol>, name: &str) -> Option<TemporaryIdentifier> {
    if let Some(id) = state.symbol_to_id_map.get(&symbol) {
        return Some(id.clone());
    }
    if is_usable_identifier(name) || !symbol.declarations().iter().copied().any(declares_local) {
        return None;
    }
    let id = temp_id(readable_name(name));
    state.symbol_to_id_map.insert(symbol, id.clone());
    // a parameter property (`constructor(private type: string)`) is two symbols: its name gives the property, and the
    // constructor uses the parameter
    if let Some(parameter) = symbol.value_declaration()
        && parameter.parent().is_some_and(|parent| tsrs_ast::is_parameter_property_declaration(parameter, parent))
    {
        let (parameter, property) = state.checker.get_symbols_of_parameter_property_declaration(parameter, name);
        state.symbol_to_id_map.insert(parameter, id.clone());
        state.symbol_to_id_map.insert(property, id.clone());
    }
    Some(id)
}

/// What is left of a name in the characters that Luau allows. A temporary starts with `_`, so keywords are fine.
pub fn readable_name(name: &str) -> String {
    let readable: String = name.chars().filter(|&c| c.is_ascii_alphanumeric() || c == '_').collect();
    if readable.is_empty() { "name".to_owned() } else { readable }
}

/// `getExtendsNode`: the class's `extends` clause type.
pub fn get_extends_node(node: P<Node>) -> Option<P<Node>> {
    let clauses = node.class_like_data()?.heritage_clauses()?;
    for &clause in clauses.nodes() {
        let heritage = clause.as_heritage_clause();
        if heritage.token == Kind::ExtendsKeyword {
            return heritage.types.get().nodes().first().copied();
        }
    }
    None
}

/// `isUsedAsStatement`: the expression's value is discarded.
pub fn is_used_as_statement(state: &TransformState<'_>, expression: P<Node>) -> bool {
    let child = skip_upwards(expression);
    let Some(parent) = child.parent() else { return false };
    match parent.kind() {
        Kind::ExpressionStatement => true,
        // part of a for statement's header, except its condition
        Kind::ForStatement => parent.as_for_statement().condition != Some(child),
        Kind::DeleteExpression => is_used_as_statement(state, parent),
        // rbxts-rs: the parts that are written as statements when the whole is one
        Kind::VoidExpression => true,
        Kind::ConditionalExpression => {
            parent.as_conditional_expression().condition != child && is_used_as_statement(state, parent)
        }
        Kind::BinaryExpression => {
            let binary = parent.as_binary_expression();
            match binary.operator_token.kind() {
                Kind::CommaToken => binary.left == child || is_used_as_statement(state, parent),
                Kind::AmpersandAmpersandToken | Kind::BarBarToken | Kind::QuestionQuestionToken => {
                    binary.right() == child && is_used_as_statement(state, parent)
                }
                _ => false,
            }
        }
        Kind::ArrowFunction => state.unused_results.contains(&parent),
        _ => false,
    }
}

/// `getStatements`: a block's statements, or the statement itself.
pub fn get_statements(statement: P<Node>) -> Vec<P<Node>> {
    if statement.kind() == Kind::Block { statement.statements().to_vec() } else { vec![statement] }
}

/// `isBlockLike`
pub fn is_block_like(node: P<Node>) -> bool {
    matches!(node.kind(), Kind::SourceFile | Kind::Block | Kind::ModuleBlock | Kind::CaseClause | Kind::DefaultClause)
}

/// `isNamespace`: a module declaration written `namespace` (not `module "x"` / `declare global`).
///
/// rbxts-rs: TypeScript 7 has no `NodeFlags.Namespace`; the declaration records its keyword instead (nested
/// `namespace A.B` parts carry the outer keyword).
pub fn is_namespace(node: P<Node>) -> bool {
    node.kind() == Kind::ModuleDeclaration && node.as_module_declaration().keyword == Kind::NamespaceKeyword
}
