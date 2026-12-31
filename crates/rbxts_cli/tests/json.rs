//! `--json` and `check` (docs/json.md), on a copy of `tests/fixtures/include_game`.

use std::io::{BufRead, BufReader};
use std::path::Path;
use std::process::{Command, Stdio};

use rbxts_test_support::{TempDir, copy_dir, node_modules_or_skip};
use serde_json::{Value, json};

const BAD: &str = "const list = [1];\nexport const x = \"é😀\" + list.length;\n";

fn project(name: &str) -> Option<TempDir> {
    let node_modules = node_modules_or_skip(&format!("json::{name}"))?;
    let mut root = TempDir::new(&format!("json-{name}"));
    copy_dir(&Path::new(env!("CARGO_MANIFEST_DIR")).join("tests/fixtures/include_game"), root.path());
    root.link("node_modules", &node_modules);
    Some(root)
}

/// The exit code and every line of stdout.
fn run(root: &Path, args: &[&str]) -> (i32, Vec<Value>) {
    let output = Command::new(env!("CARGO_BIN_EXE_rbxtsc")).args(args).current_dir(root).output().unwrap();
    let stdout = String::from_utf8(output.stdout).unwrap();
    let events = stdout.lines().map(|line| serde_json::from_str(line).expect(line)).collect();
    (output.status.code().unwrap(), events)
}

fn bad_length() -> Value {
    json!({
        "event": "diagnostic", "severity": "error", "code": "TS2339", "file": "src/shared/bad.ts",
        "line": 2, "column": 31, "endLine": 2, "endColumn": 37,
        "message": "Property 'length' does not exist on type 'number[]'.", "hint": "Write `list.size()`.",
        "source": "export const x = \"é😀\" + list.length;",
    })
}

#[test]
fn errors_are_json_lines() {
    let Some(root) = project("errors") else { return };
    std::fs::write(root.path().join("src/shared/bad.ts"), BAD).unwrap();
    std::fs::write(root.path().join("src/shared/loop.ts"), "\tfor (const key in {}) print(key);\nexport {};\n")
        .unwrap();
    for command in ["build", "check"] {
        let (code, events) = run(root.path(), &[command, "--json"]);
        assert_eq!((code, events.len()), (1, 3), "{events:?}");
        assert_eq!(events[0], bad_length());
        assert_eq!(events[1]["code"], "noForInStatement");
        assert_eq!(events[1]["message"], "for-in loop statements are not supported!");
        assert_eq!(events[1]["hint"], "Use `for (const [key, value] of pairs(object))` instead.");
        assert_eq!(
            (&events[1]["column"], &events[1]["source"]),
            (&json!(2), &json!("\tfor (const key in {}) print(key);"))
        );
        assert_eq!((&events[2]["event"], &events[2]["ok"]), (&json!("build-end"), &json!(false)));
        assert_eq!((&events[2]["errors"], &events[2]["written"]), (&json!(2), &json!([])));
    }
    let (code, events) = run(root.path(), &["--json", "--bogus"]);
    assert_eq!(code, 1);
    assert_eq!(events.len(), 1);
    assert_eq!(events[0]["message"], "Unknown argument: bogus");
}

#[test]
fn check_writes_nothing() {
    let Some(root) = project("check") else { return };
    let (code, events) = run(root.path(), &["check", "--json"]);
    assert_eq!((code, &events[0]["ok"], &events[0]["transformed"]), (0, &json!(true), &json!(2)));
    assert!(!root.path().join("out").exists() && !root.path().join("include").exists());
    // what is there stays as it is, also an output that a build would delete
    std::fs::create_dir_all(root.path().join("out")).unwrap();
    std::fs::write(root.path().join("out/old.luau"), "").unwrap();
    assert_eq!(run(root.path(), &["check"]).0, 0);
    assert_eq!(std::fs::read_dir(root.path().join("out")).unwrap().count(), 1);
    let output =
        Command::new(env!("CARGO_BIN_EXE_rbxtsc")).args(["check", "-w"]).current_dir(root.path()).output().unwrap();
    assert!(String::from_utf8_lossy(&output.stdout).starts_with("`rbxtsc check` checks once."));
}

#[test]
fn a_watcher_prints_only_json() {
    let Some(root) = project("watch") else { return };
    let mut child = Command::new(env!("CARGO_BIN_EXE_rbxtsc"))
        .args(["--json", "-w"])
        .current_dir(root.path())
        .env("RBXTS_WATCH_MEMORY_LIMIT_MB", "0")
        .stdout(Stdio::piped())
        .spawn()
        .unwrap();
    let mut lines = BufReader::new(child.stdout.take().unwrap()).lines();
    let mut next = || serde_json::from_str::<Value>(&lines.next().unwrap().unwrap()).unwrap();
    assert_eq!(next()["event"], "build-start");
    assert_eq!(next()["ok"], true);
    std::fs::write(root.path().join("src/shared/bad.ts"), BAD).unwrap();
    // a slow disk can give the watcher the file before its text is in it
    let error = loop {
        let event = next();
        if event["event"] == "diagnostic" {
            break event;
        }
    };
    assert_eq!(error, bad_length());
    assert_eq!(next()["errors"], 1);
    let _ = child.kill();
    let _ = child.wait();
}

/// A warning of a file that a later build doesn't compile again has the same code there.
#[test]
fn a_warning_keeps_its_code_in_the_next_build() {
    let Some(root) = project("json-replay") else { return };
    let tsconfig = std::fs::read_to_string(root.path().join("tsconfig.json")).unwrap();
    let incremental = tsconfig.replacen("\"compilerOptions\": {", "\"compilerOptions\": { \"incremental\": true,", 1);
    assert_ne!(tsconfig, incremental);
    std::fs::write(root.path().join("tsconfig.json"), incremental).unwrap();
    std::fs::write(root.path().join("src/warned.ts"), "// !native\nprint(1);\nexport {};\n").unwrap();
    let warning = |(code, events): (i32, Vec<Value>)| {
        assert_eq!(code, 0, "{events:?}");
        let warnings: Vec<Value> = events.into_iter().filter(|e| e["event"] == "diagnostic").collect();
        assert_eq!(warnings.len(), 1, "{warnings:?}");
        warnings[0].clone()
    };
    let first = warning(run(root.path(), &["--json"]));
    assert_eq!(first["code"], "directiveIgnored");
    assert_eq!(warning(run(root.path(), &["--json"])), first);
}
