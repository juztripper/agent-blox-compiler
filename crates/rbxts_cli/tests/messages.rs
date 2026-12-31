//! What `rbxtsc` says about code that it refuses: every file of `tests/fixtures/messages/src` has code of one kind that
//! agents and newcomers write, and `expected.txt` is the plain output for them all (`RBXTS_RS_FIXTURE_UPDATE=1` writes
//! it). A message that a reader can't act on is a bug.

use std::path::Path;
use std::process::Command;

use rbxts_test_support::{TempDir, copy_dir, node_modules_or_skip, update_expected};

#[test]
fn messages() {
    let Some(node_modules) = node_modules_or_skip("messages::messages") else { return };
    let fixture = Path::new(env!("CARGO_MANIFEST_DIR")).join("tests/fixtures/messages");
    let mut root = TempDir::new("messages");
    copy_dir(&fixture, root.path());
    root.link("node_modules", &node_modules);
    let mut command = Command::new(env!("CARGO_BIN_EXE_rbxtsc"));
    let output = command.current_dir(root.path()).env("NO_COLOR", "1").output().unwrap();
    assert_eq!(output.status.code(), Some(1));
    let expected = fixture.join("expected.txt");
    if !update_expected(&expected, &output.stdout) {
        assert_eq!(String::from_utf8_lossy(&output.stdout), std::fs::read_to_string(expected).unwrap());
    }
}
