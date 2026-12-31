//! The runtime library (`include/RuntimeLib.luau`, `include/Promise.luau`) in Lune: `tests/runtime/check.luau` runs the
//! specs beside it (skipped, and said so, without `lune` on the PATH). The `stockfix` fixture runs compiled code with
//! the same library.

use std::collections::BTreeSet;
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

/// The names that the compiler reads from `TS` (`state.ts(node, "name")`), found in its sources.
fn names_in(folder: &Path, names: &mut BTreeSet<String>) {
    for entry in std::fs::read_dir(folder).unwrap() {
        let path = entry.unwrap().path();
        if path.is_dir() {
            names_in(&path, names);
        } else if path.extension().is_some_and(|extension| extension == "rs") {
            let source = std::fs::read_to_string(&path).unwrap();
            for call in source.split("state.ts(").skip(1) {
                // the name is the last argument
                let name = call.split("\")").next().unwrap().rsplit('"').next().unwrap();
                if name.chars().all(|c| c.is_ascii_alphabetic() || c == '_') {
                    names.insert(name.to_owned());
                }
            }
        }
    }
}

#[test]
fn every_name_the_compiler_writes_is_in_the_runtime_library() {
    let folder = Path::new(env!("CARGO_MANIFEST_DIR"));
    let library = std::fs::read_to_string(folder.join("include/RuntimeLib.luau")).unwrap();
    let mut names = BTreeSet::new();
    names_in(&folder.join("src"), &mut names);
    assert!(names.contains("import") && names.contains("TRY_RETURN"), "{names:?}");
    for name in names {
        assert!(
            library.contains(&format!("function TS.{name}(")) || library.contains(&format!("\nTS.{name} = ")),
            "RuntimeLib.luau has no TS.{name}"
        );
    }
}
