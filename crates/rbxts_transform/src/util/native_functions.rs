//! rbxts-rs: `/** @native */` above a function is Luau's `@native`, which compiles this one function to machine code.
//! roblox-ts keeps it as a comment.

use rustc_hash::FxHashSet;
use tsrs_ast::{Kind, Node, NodeFlags};
use tsrs_core::{P, TextRange};

use crate::classes::transform_state::TransformState;
use crate::shared::diagnostics::errors;
use crate::util::traversal::{get_ancestor, has_declare_modifier, is_function_like, skip_downwards};

const TAG: &str = "@native";

/// The text of a line of a comment, without the delimiters and the gutter.
fn text_of_line(line: &str) -> &str {
    let line = line.trim();
    let line = line.strip_prefix("/**").unwrap_or(line);
    line.strip_suffix("*/").unwrap_or(line).trim_start_matches(|c: char| c == '*' || c.is_whitespace()).trim_end()
}

/// `/** @native */`, also below or above other lines. A tag starts its line: `/** Not @native yet. */` has none.
pub fn has_native_tag(comment: &str) -> bool {
    comment.starts_with("/**")
        && comment.lines().map(text_of_line).any(|line| {
            line.strip_prefix(TAG).is_some_and(|rest| !rest.starts_with(|c: char| c.is_alphanumeric() || c == '_'))
        })
}

/// The text of a comment in the output, without the tag. None if there is nothing else in it.
pub fn without_native_tag(text: &str) -> Option<String> {
    let lines: Vec<&str> = text.split('\n').filter(|line| line.trim() != TAG).collect();
    match lines[..] {
        // (with the space of a comment of one line, so that it doesn't start with `--!` or `--[[`)
        [line] => (!line.trim().is_empty()).then(|| format!(" {}", line.trim_start())),
        _ => lines.iter().any(|line| !line.trim().is_empty()).then(|| lines.join("\n")),
    }
}

/// What a comment above a node is about.
enum Target {
    Function(P<Node>),
    /// It has no Luau: a type, or something that is declared elsewhere.
    Nothing,
    Other,
}

fn target_of_value(value: Option<P<Node>>) -> Target {
    match value.map(skip_downwards) {
        Some(value) if matches!(value.kind(), Kind::ArrowFunction | Kind::FunctionExpression) => {
            Target::Function(value)
        }
        _ => Target::Other,
    }
}

fn target_of(node: P<Node>) -> Target {
    if node.flags().intersects(NodeFlags::Ambient) || has_declare_modifier(node) {
        return Target::Nothing;
    }
    match node.kind() {
        Kind::FunctionDeclaration | Kind::MethodDeclaration | Kind::Constructor => {
            // the tag can stand above an overload
            let with_body = |declaration: &&P<Node>| declaration.body().is_some();
            let declarations = node.symbol().map_or(&[][..], |symbol| symbol.declarations());
            let function =
                if node.body().is_some() { Some(node) } else { declarations.iter().find(with_body).copied() };
            function.map_or(Target::Other, Target::Function)
        }
        Kind::VariableStatement => match node.as_variable_statement().declaration_list.as_variable_declaration_list() {
            list if list.declarations.nodes().len() == 1 => target_of_value(list.declarations.nodes()[0].initializer()),
            _ => Target::Other,
        },
        Kind::VariableDeclaration | Kind::PropertyDeclaration | Kind::PropertyAssignment => {
            target_of_value(node.initializer())
        }
        Kind::ExportAssignment => target_of_value(node.expression()),
        Kind::ExpressionStatement => match node.expression() {
            Some(e)
                if e.kind() == Kind::BinaryExpression
                    && e.as_binary_expression().operator_token.kind() == Kind::EqualsToken =>
            {
                target_of_value(Some(e.as_binary_expression().right()))
            }
            _ => Target::Other,
        },
        Kind::InterfaceDeclaration
        | Kind::TypeAliasDeclaration
        | Kind::MethodSignature
        | Kind::PropertySignature
        | Kind::CallSignature
        | Kind::ConstructSignature
        | Kind::IndexSignature => Target::Nothing,
        // (this file reports these on its own)
        Kind::GetAccessor | Kind::SetAccessor => Target::Nothing,
        _ => target_of_value(Some(node)),
    }
}

/// Finds out whether the file is native, and the functions with the tag in it, and reports the tags that are above something else.
pub fn find_native_functions(state: &mut TransformState<'_>) {
    state.is_native_file = tsrs_scanner::get_leading_comment_ranges(state.source_file_text, 0).any(|range| {
        let (start, end) = (range.text_range.pos(), range.text_range.end());
        let (start, end) = (start.expect_source("comment") as usize, end.expect_source("comment") as usize);
        state.source_file_text[start..end].trim_end() == "//!native"
    });
    if !state.source_file_text.contains(TAG) {
        return;
    }
    // the outermost node that a comment leads, which comes first
    fn walk(state: &mut TransformState<'_>, node: P<Node>, seen: &mut FxHashSet<usize>, found: &mut Vec<Found>) {
        if let Some(pos) = node.pos().source_offset().filter(|_| node.kind() != Kind::SourceFile) {
            // (one on the line of the token before it, as in `map(/** @native */ (x) => …)`, trails that token)
            let trailing = tsrs_scanner::get_trailing_comment_ranges(state.source_file_text, pos);
            let leading = tsrs_scanner::get_leading_comment_ranges(state.source_file_text, pos);
            for range in trailing.into_iter().chain(leading) {
                let place = range.text_range;
                let start = place.pos().expect_source("comment") as usize;
                let end = place.end().expect_source("comment") as usize;
                if has_native_tag(&state.source_file_text[start..end]) && seen.insert(start) {
                    found.push((node, place));
                }
            }
        }
        node.for_each_child(&mut |child| {
            walk(state, child, seen, found);
            false
        });
    }
    type Found = (P<Node>, TextRange);
    let mut found: Vec<Found> = Vec::new();
    walk(state, state.source_file.as_node(), &mut FxHashSet::default(), &mut found);
    for (node, place) in found {
        match target_of(node) {
            Target::Function(function) => drop(state.native_functions.insert(function)),
            Target::Nothing => {}
            Target::Other => {
                let is_class = matches!(node.kind(), Kind::ClassDeclaration | Kind::ClassExpression);
                let advice = if is_class {
                    "Write it above each method that should be native, or `//!native` at the top of the file for all of its \
                     functions."
                } else {
                    "Write it directly in front of the function, such as `useCallback(/** @native */ () => …)`."
                };
                state.add_diagnostic(errors::native_without_function(state.source_file, place, advice));
            }
        }
    }
}

/// The statement or block `node` belongs to a function with the tag, so the Luau functions that it needs, such as that of
/// a `try`, are native too.
pub fn is_in_native_function(state: &TransformState<'_>, node: P<Node>) -> bool {
    !state.native_functions.is_empty()
        && get_ancestor(node, is_function_like).is_some_and(|function| state.native_functions.contains(&function))
}

#[cfg(test)]
mod tests {
    use super::{has_native_tag, without_native_tag};

    #[test]
    fn a_tag_starts_its_line() {
        for comment in ["/** @native */", "/**@native*/", "/**\n * Moves all.\n * @native\n */", "/** @native, hot */"]
        {
            assert!(has_native_tag(comment), "{comment}");
        }
        for comment in ["/* @native */", "/** Not @native yet. */", "/** @nativeCode */", "/** native */"] {
            assert!(!has_native_tag(comment), "{comment}");
        }
        assert_eq!(without_native_tag(" @native"), None);
        assert_eq!(without_native_tag("Moves all.\n@native").as_deref(), Some(" Moves all."));
        assert_eq!(without_native_tag("Moves all.\n@native\n@param dt").as_deref(), Some("Moves all.\n@param dt"));
    }
}
