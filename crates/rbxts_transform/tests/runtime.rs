//! The runtime library (`include/RuntimeLib.luau`, `include/Promise.luau`) in Lune: `tests/runtime/check.luau` runs the
//! specs beside it (skipped, and said so, without `lune` on the PATH). The `stockfix` fixture runs compiled code with
//! the same library.

use std::io::Write as _;
use std::path::Path;
use std::process::Command;

#[test]
fn runtime_library() {
    let folder = Path::new(env!("CARGO_MANIFEST_DIR"));
    match Command::new("lune").args(["run", "tests/runtime/check.luau"]).current_dir(folder).output() {
        Err(e) => {
            let _ = writeln!(std::io::stderr(), "runtime_library skipped: lune: {e}");
        }
        Ok(output) => assert!(
            output.status.success(),
            "tests/runtime/check.luau:\n{}{}",
            String::from_utf8_lossy(&output.stdout),
            String::from_utf8_lossy(&output.stderr)
        ),
    }
}
