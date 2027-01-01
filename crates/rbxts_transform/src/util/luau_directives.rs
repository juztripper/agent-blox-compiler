//! rbxts-rs: Luau's directives in comments: `//!native` becomes `--!native`, which Luau only reads above the first code.
//! roblox-ts copies them like any comment, so a wrong one is lost without a word.

use rbxts_luau::Stmt;

use crate::classes::transform_state::TransformState;
use crate::shared::diagnostics::warnings;

const DIRECTIVES: [&str; 6] = ["native", "optimize", "strict", "nonstrict", "nocheck", "nolint"];

/// A comment that Luau can read as a directive: `!native`, also one that it learns later, but not the text `! note`.
pub fn is_directive(statement: &Stmt) -> bool {
    let is_name = |text: &str| text.chars().next().is_some_and(char::is_alphabetic);
    matches!(statement, Stmt::Comment(text) if text.strip_prefix('!').is_some_and(is_name))
}

/// How many letters are missing, wrong or too many in `a` to be `b`.
fn distance(a: &str, b: &str) -> usize {
    let mut row: Vec<usize> = (0..=b.len()).collect();
    for (i, x) in a.bytes().enumerate() {
        let mut before = std::mem::replace(&mut row[0], i + 1);
        for (j, y) in b.bytes().enumerate() {
            let substituted = before + usize::from(x != y);
            before = row[j + 1];
            row[j + 1] = substituted.min(before + 1).min(row[j] + 1);
        }
    }
    row[b.len()]
}

/// Warns about the comments that look like directives, and that Luau will ignore. `leading`: the comments above the
/// first code of the output.
pub fn check_directives(state: &mut TransformState<'_>, leading: &[Stmt]) {
    let mut comments = std::mem::take(&mut state.directive_comments);
    // the comments of a statement are read twice when a function moves before it
    comments.sort_by_key(|(place, _)| place.pos().source_offset());
    comments.dedup_by_key(|(place, _)| place.pos().source_offset());
    for (place, text) in comments {
        if text.trim() == "@native" {
            let reason = "`@native` in a comment with `//` does nothing.";
            let advice = "Write `/** @native */` above the function.";
            state.add_diagnostic(warnings::directive_ignored(state.source_file, place, reason, advice));
            continue;
        }
        let words: Vec<&str> = text.split_whitespace().collect();
        // `!native`, or `! native`; more words than a directive takes are prose
        let (name, arguments) = match words[..] {
            ["!", name, ref arguments @ ..] => (name, arguments),
            [first, ref arguments @ ..] if first.starts_with('!') => (&first[1..], arguments),
            _ => continue,
        };
        let name = name.to_lowercase();
        let Some(meant) = DIRECTIVES.iter().find(|known| distance(&name, known) <= known.len() / 4) else { continue };
        if arguments.len() > usize::from(matches!(*meant, "optimize" | "nolint")) {
            continue;
        }
        let is_written_right = text.starts_with(&format!("!{meant}"));
        let (reason, advice) = if !is_written_right {
            (
                format!("Luau has no directive `{}`, and ignores this comment.", text.trim_end()),
                format!("Write `//!{meant}`."),
            )
        } else if !leading.iter().any(|comment| matches!(comment, Stmt::Comment(other) if other == text)) {
            (
                "Luau only reads directives above the first code of a file, and ignores this one.".to_owned(),
                "Move it to the top of the file, above the imports.".to_owned(),
            )
        } else {
            continue;
        };
        state.add_diagnostic(warnings::directive_ignored(state.source_file, place, &reason, &advice));
    }
}
