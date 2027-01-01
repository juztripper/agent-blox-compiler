//! `templates/compiler` is a project's own rbxtsc, with plugins. `tools/test-template.mjs` checks that it builds this version of the compiler,
//! with this version of Rust. Skipped with a note without Node, unless tests are required (`CI` or `RBXTS_RS_FIXTURE_REQUIRE=1`).

use std::path::Path;
use std::process::Command;

#[test]
fn template_builds_this_version() {
    let script = Path::new(env!("CARGO_MANIFEST_DIR")).join("../../tools/test-template.mjs");
    let output = match Command::new("node").arg(&script).output() {
        Ok(output) => output,
        Err(e) => return rbxts_test_support::skip("template", &format!("cannot run node: {e}")),
    };
    let stdout = String::from_utf8_lossy(&output.stdout);
    let stderr = String::from_utf8_lossy(&output.stderr);
    assert!(output.status.success(), "node {}: {}\n{stdout}{stderr}", script.display(), output.status);
}
