//! `--json`: what a build has to say, as one JSON object a line (docs/json.md). For programs, and for agents that would
//! otherwise read positions and suggestions out of text.

use rbxts_transform::CompileReport;
use rbxts_transform::shared::diagnostics::{name_of, text_diagnostic};
use serde_json::{Map, Value, json};
use tsrs_ast::{Diagnostic, SourceFile};
use tsrs_core::P;
use tsrs_core::tspath;
use tsrs_diagnostics::Category;

use crate::stdout;

/// The longest source line that is given whole (a generated file can be one line).
const LONGEST_LINE: usize = 300;

/// Prints one object on a line of its own.
pub fn print(event: &Value) {
    stdout::line(&event.to_string());
}

/// An error without a place: a wrong argument, a crash.
pub fn error(code: &str, message: &str) -> Value {
    json!({ "event": "diagnostic", "severity": "error", "code": code, "message": message })
}

/// The errors and warnings of a build.
pub fn diagnostics(report: &CompileReport, reported: &[P<Diagnostic>], cwd: &str) -> Vec<Value> {
    let warnings = report.warnings.iter().map(|warning| text_diagnostic(warning, Category::Warning));
    warnings.chain(reported.iter().copied()).map(|d| diagnostic(d, cwd)).collect()
}

/// The end of a build. `written` and `deleted` are paths, also the ones of files that are not Luau.
pub fn build_end(generation: u64, report: &CompileReport, counts: (usize, usize), summary: &BuildFiles<'_>) -> Value {
    json!({
        "event": "build-end",
        "gen": generation,
        "ok": !report.has_errors(),
        "errors": counts.0,
        "warnings": counts.1,
        "all": summary.all,
        "transformed": report.files.len(),
        "written": summary.written,
        "deleted": summary.deleted,
    })
}

/// What a build did to files.
#[derive(Default)]
pub struct BuildFiles<'a> {
    /// Every file was transformed.
    pub all: bool,
    pub written: &'a [String],
    pub deleted: &'a [String],
}

/// How many errors and warnings.
pub fn counts(diagnostics: &[Value]) -> (usize, usize) {
    let count = |severity: &str| diagnostics.iter().filter(|d| d["severity"] == severity).count();
    (count("error"), count("warning"))
}

fn diagnostic(d: P<Diagnostic>, cwd: &str) -> Value {
    let mut out = Map::new();
    out.insert("event".into(), "diagnostic".into());
    out.insert("severity".into(), d.category().name().into());
    out.insert("code".into(), code(d).into());
    let (message, hint) = split_hint(&rbxts_project::flatten_diagnostic_message(d, "\n"));
    place(d, cwd, &mut out);
    out.insert("message".into(), message.into());
    if let Some(hint) = hint {
        out.insert("hint".into(), hint.into());
    }
    if let Some(source) = d.file().zip(d.pos()).map(|(file, pos)| source_line(file, pos)) {
        out.insert("source".into(), source.into());
    }
    let related: Vec<Value> = d
        .related_information()
        .iter()
        .map(|&related| {
            let mut out = Map::new();
            place(related, cwd, &mut out);
            out.insert("message".into(), rbxts_project::flatten_diagnostic_message(related, "\n").into());
            Value::Object(out)
        })
        .collect();
    if !related.is_empty() {
        out.insert("related".into(), related.into());
    }
    Value::Object(out)
}

/// `TS2339`, roblox-ts's name of its error (`noForInStatement`), or what a plugin gave.
fn code(d: P<Diagnostic>) -> String {
    if d.code() > 0 {
        return format!("TS{}", d.code());
    }
    name_of(d).unwrap_or_else(|| {
        let slot = rbxts_transform::plugins::diagnostic_code_slot(d).unwrap_or_else(|| "roblox-ts".to_owned());
        if slot.starts_with(|c: char| c.is_ascii_digit()) { format!("TS{slot}") } else { slot.trim().to_owned() }
    })
}

/// The file, and lines and columns from 1, as an editor shows them (columns in UTF-16). The end is behind the last
/// character.
fn place(d: P<Diagnostic>, cwd: &str, out: &mut Map<String, Value>) {
    let (Some(file), Some(pos), Some(end)) = (d.file(), d.pos(), d.end()) else { return };
    out.insert("file".into(), relative_path(file.file_name(), cwd).into());
    for (position, line_key, column_key) in [(pos, "line", "column"), (end, "endLine", "endColumn")] {
        let (line, column) = tsrs_scanner::get_ecma_line_and_utf16_character_of_position(&*file, position);
        out.insert(line_key.into(), (line + 1).into());
        out.insert(column_key.into(), (column + 1).into());
    }
}

/// A path from the working directory, with forward slashes, as the plain output has it.
fn relative_path(path: &str, cwd: &str) -> String {
    let case_sensitive = rbxts_project::os_case_sensitive_file_names();
    tspath::relative_path_from_path(&tspath::normalize_path(cwd), path, case_sensitive)
        .unwrap_or_else(|| path.to_owned())
}

/// The line of source text that `pos` is on, with its indentation, so that columns fit.
fn source_line(file: P<SourceFile>, pos: u32) -> String {
    let text = file.text();
    let pos = pos as usize;
    let start = text[..pos].rfind('\n').map_or(0, |at| at + 1);
    let end = text[pos..].find('\n').map_or(text.len(), |at| pos + at);
    let line = text[start..end].trim_end();
    if line.len() <= LONGEST_LINE {
        return line.to_owned();
    }
    let mut cut = LONGEST_LINE;
    while !line.is_char_boundary(cut) {
        cut -= 1;
    }
    format!("{}…", &line[..cut])
}

/// A message without its suggestion, and the suggestion. Both roblox-ts's errors and the hints on TypeScript's have it
/// in a line that starts with `Suggestion:`.
fn split_hint(message: &str) -> (String, Option<String>) {
    let mut text: Vec<&str> = Vec::new();
    let mut hint: Vec<&str> = Vec::new();
    for line in message.lines() {
        if let Some(first) = line.trim_start().strip_prefix("Suggestion: ") {
            hint.push(first);
        } else if hint.is_empty() || line.starts_with("More information: ") {
            text.push(line);
        } else {
            hint.push(line);
        }
    }
    (text.join("\n"), (!hint.is_empty()).then(|| hint.join("\n")))
}

#[cfg(test)]
mod tests {
    use super::split_hint;

    #[test]
    fn a_suggestion_is_a_field_of_its_own() {
        let split = |text| split_hint(text);
        assert_eq!(split("a\n  b"), ("a\n  b".to_owned(), None));
        assert_eq!(split("a\n  Suggestion: b"), ("a".to_owned(), Some("b".to_owned())));
        let long = "a\nSuggestion: b:\n{\n}\nMore information: url";
        assert_eq!(split(long), ("a\nMore information: url".to_owned(), Some("b:\n{\n}".to_owned())));
    }
}
