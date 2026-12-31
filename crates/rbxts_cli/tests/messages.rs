//! What `rbxtsc` says about code that it refuses: every file of `tests/fixtures/messages/src` has code of one kind that
//! agents and newcomers write, and `expected.txt` is the plain output for them all (`RBXTS_RS_FIXTURE_UPDATE=1` writes
//! it). A message that a reader can't act on is a bug.

use std::path::Path;
use std::process::Command;

use rbxts_test_support::{TempDir, copy_dir, node_modules_or_skip, update_expected};

/// The exit code and the plain output of `rbxtsc` in a copy of `tests/fixtures/<name>`.
fn build(name: &str) -> Option<(Option<i32>, String)> {
    let node_modules = node_modules_or_skip(&format!("messages::{name}"))?;
    let mut root = TempDir::new(name);
    copy_dir(&Path::new(env!("CARGO_MANIFEST_DIR")).join("tests/fixtures").join(name), root.path());
    root.link("node_modules", &node_modules);
    let mut command = Command::new(env!("CARGO_BIN_EXE_rbxtsc"));
    let output = command.current_dir(root.path()).env("NO_COLOR", "1").output().unwrap();
    Some((output.status.code(), String::from_utf8_lossy(&output.stdout).into_owned()))
}

#[test]
fn messages() {
    let Some((code, output)) = build("messages") else { return };
    assert_eq!(code, Some(1));
    let expected = Path::new(env!("CARGO_MANIFEST_DIR")).join("tests/fixtures/messages/expected.txt");
    if !update_expected(&expected, output.as_bytes()) {
        assert_eq!(output, std::fs::read_to_string(expected).unwrap());
    }
}

/// What the hints say to write compiles.
#[test]
fn what_messages_suggest_compiles() {
    let Some(built) = build("messages_fixed") else { return };
    assert_eq!(built, (Some(0), String::new()));
}
