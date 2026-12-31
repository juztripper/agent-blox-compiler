//! The `rbxtsc` binary on copies of `tests/fixtures/include_game`: the runtime include copy (`copyInclude`) and the
//! command line's behaviour and output shape against stock roblox-ts's (exit codes, stdout).
//!
//! The expected outputs were taken from roblox-ts master (68648b0, `node out/CLI/cli.js`) on the same projects.

use std::path::{Path, PathBuf};
use std::process::Command;

const RBXTSC: &str = env!("CARGO_BIN_EXE_rbxtsc");

fn node_modules() -> Option<PathBuf> {
    let path = rbxts_test_support::node_modules().unwrap_or_default();
    if path.join("@rbxts").join("compiler-types").is_dir() {
        Some(path)
    } else {
        rbxts_test_support::skip(module_path!(), "no node_modules with the roblox-ts tests' packages");
        None
    }
}

fn copy_dir(from: &Path, to: &Path) {
    std::fs::create_dir_all(to).unwrap();
    for entry in std::fs::read_dir(from).unwrap() {
        let entry = entry.unwrap();
        let target = to.join(entry.file_name());
        if entry.file_type().unwrap().is_dir() {
            copy_dir(&entry.path(), &target);
        } else {
            std::fs::copy(entry.path(), target).unwrap();
        }
    }
}

/// A temporary root holding a copy of the fixture at `game`, its `node_modules` a junction to the shared one.
struct Fixture {
    root: PathBuf,
    game: PathBuf,
}

impl Fixture {
    fn new(name: &str, node_modules: &Path) -> Fixture {
        let root = rbxts_test_support::temp_dir().join(format!("rbxts-rs-include-{name}-{}", std::process::id()));
        remove_tree(&root);
        let game = root.join("game");
        copy_dir(&Path::new(env!("CARGO_MANIFEST_DIR")).join("tests/fixtures/include_game"), &game);
        rbxts_test_support::link_dir(&game.join("node_modules"), node_modules);
        Fixture { root, game }
    }

    /// Runs `rbxtsc` in `cwd`, its output pretty as in a terminal: (exit code, stdout).
    fn run(&self, cwd: &Path, args: &[&str]) -> (i32, String) {
        let output = Command::new(RBXTSC).args(args).current_dir(cwd).env("FORCE_COLOR", "1").output().unwrap();
        let stdout = String::from_utf8_lossy(&output.stdout).into_owned();
        assert!(output.stderr.is_empty(), "stderr: {}", String::from_utf8_lossy(&output.stderr));
        (output.status.code().unwrap_or(-1), stdout)
    }

    fn build(&self, args: &[&str]) -> (i32, String) {
        self.run(&self.game, args)
    }

    /// The files under `dir` of the copy, relative, sorted.
    fn files(&self, dir: &str) -> Vec<String> {
        let mut files = Vec::new();
        let base = self.game.join(dir);
        let mut stack = vec![base.clone()];
        while let Some(directory) = stack.pop() {
            let Ok(entries) = std::fs::read_dir(&directory) else { continue };
            for entry in entries.flatten() {
                if entry.file_type().unwrap().is_dir() {
                    stack.push(entry.path());
                } else {
                    files.push(entry.path().strip_prefix(&base).unwrap().to_string_lossy().replace('\\', "/"));
                }
            }
        }
        files.sort();
        files
    }
}

/// Removes a tree, a junction inside it as a link (never its target).
fn remove_tree(root: &Path) {
    let link = root.join("game").join("node_modules");
    if std::fs::symlink_metadata(&link).is_ok() {
        let _ = std::fs::remove_dir(&link);
    }
    let _ = std::fs::remove_dir_all(root);
}

impl Drop for Fixture {
    fn drop(&mut self) {
        remove_tree(&self.root);
    }
}

fn embedded(name: &str) -> Vec<u8> {
    std::fs::read(Path::new(env!("CARGO_MANIFEST_DIR")).join("../rbxts_transform/include").join(name)).unwrap()
}

/// A roblox-ts text diagnostic alone, as tsc's reporter prints a diagnostic without a file, then tsc's error summary.
fn text_error(message: &str) -> String {
    format!("\u{1b}[91merror\u{1b}[0m\u{1b}[90m TS roblox-ts: \u{1b}[0m{message}\n\nFound 1 error.\n\n")
}

#[test]
fn copies_the_runtime_files_only_when_changed() {
    let Some(node_modules) = node_modules() else { return };
    let fixture = Fixture::new("default", &node_modules);
    assert_eq!(fixture.build(&[]), (0, String::new()));
    assert_eq!(fixture.files("include"), ["Promise.luau", "RuntimeLib.luau"]);
    assert_eq!(std::fs::read(fixture.game.join("include/RuntimeLib.luau")).unwrap(), embedded("RuntimeLib.luau"));
    assert_eq!(std::fs::read(fixture.game.join("include/Promise.luau")).unwrap(), embedded("Promise.luau"));
    assert_eq!(fixture.files("out"), ["server/main.server.luau", "shared/greet.luau"]);

    // unchanged files are not written again
    let runtime = fixture.game.join("include/RuntimeLib.luau");
    let before = std::fs::metadata(&runtime).unwrap().modified().unwrap();
    std::thread::sleep(std::time::Duration::from_millis(50));
    assert_eq!(fixture.build(&[]).0, 0);
    assert_eq!(std::fs::metadata(&runtime).unwrap().modified().unwrap(), before);

    // other files in the include folder stay; a `.lua` beside a `.luau` runtime file goes
    std::fs::write(fixture.game.join("include/RuntimeLib.lua"), "stale").unwrap();
    std::fs::write(fixture.game.join("include/keep.json"), "{}").unwrap();
    assert_eq!(fixture.build(&[]).0, 0);
    assert_eq!(fixture.files("include"), ["Promise.luau", "RuntimeLib.luau", "keep.json"]);

    // `--luau false`: `.lua` names, and the `.luau` files go
    assert_eq!(fixture.build(&["--luau", "false"]).0, 0);
    assert_eq!(fixture.files("include"), ["Promise.lua", "RuntimeLib.lua", "keep.json"]);
    assert_eq!(std::fs::read(fixture.game.join("include/RuntimeLib.lua")).unwrap(), embedded("RuntimeLib.luau"));
}

/// Another package can bring an old roblox-ts, whose `TS.try` swallows errors: its runtime files are never taken, and
/// the ones that a release wrote as `.lua` go.
#[test]
fn a_roblox_ts_package_does_not_give_the_runtime_files() {
    let Some(node_modules) = node_modules() else { return };
    let fixture = Fixture::new("package", &node_modules);
    let package = fixture.root.join("node_modules/roblox-ts");
    std::fs::create_dir_all(package.join("include")).unwrap();
    std::fs::write(package.join("package.json"), r#"{ "name": "roblox-ts", "version": "2.3.0" }"#).unwrap();
    std::fs::create_dir_all(fixture.game.join("include")).unwrap();
    for name in ["RuntimeLib.lua", "Promise.lua"] {
        std::fs::write(package.join("include").join(name), "-- 2.3.0\n").unwrap();
        std::fs::write(fixture.game.join("include").join(name), "-- 2.3.0\n").unwrap();
    }

    // `-p <dir>` from elsewhere
    let game = fixture.game.to_string_lossy().into_owned();
    assert_eq!(fixture.run(&fixture.root, &["-p", &game]), (0, String::new()));
    assert_eq!(fixture.files("include"), ["Promise.luau", "RuntimeLib.luau"]);
    assert_eq!(std::fs::read(fixture.game.join("include/RuntimeLib.luau")).unwrap(), embedded("RuntimeLib.luau"));
}

#[test]
fn no_copy_for_packages_or_no_include() {
    let Some(node_modules) = node_modules() else { return };
    let fixture = Fixture::new("none", &node_modules);
    assert_eq!(fixture.build(&["--noInclude"]), (0, String::new()));
    assert!(fixture.files("include").is_empty());
    assert_eq!(fixture.files("out"), ["server/main.server.luau", "shared/greet.luau"]);

    assert_eq!(fixture.build(&["--type", "package"]), (0, String::new()));
    assert!(fixture.files("include").is_empty());

    // a scoped package.json name makes a package: no Rojo file needed, no include copy
    std::fs::write(fixture.game.join("package.json"), r#"{ "name": "@scope/include-game", "version": "1.0.0" }"#)
        .unwrap();
    std::fs::remove_file(fixture.game.join("default.project.json")).unwrap();
    std::fs::remove_dir_all(fixture.game.join("out")).unwrap();
    assert_eq!(fixture.build(&[]), (0, String::new()));
    assert!(fixture.files("include").is_empty());
    assert_eq!(fixture.files("out"), ["server/main.server.luau", "shared/greet.luau"]);

    // an explicit type wins over package.json, as in roblox-ts (a model then needs its Rojo file)
    let expected = format!(
        "There is no Rojo project file in \"{}\".\nSuggestion: Create a \"default.project.json\" there, or give the \
         path of yours with --rojo. Only packages, which have a scope in their name (\"@scope/name\"), do without one.",
        fixture.game.display()
    );
    assert_eq!(fixture.build(&["--type", "model"]), (1, text_error(&expected)));
    assert!(fixture.files("include").is_empty(), "a failed build writes nothing (rbxts-rs)");
}

#[test]
fn include_path_and_rojo_options() {
    let Some(node_modules) = node_modules() else { return };
    let fixture = Fixture::new("paths", &node_modules);
    // an include folder the Rojo project does not map: an error, and nothing written
    let expected = format!(
        "The Rojo project \"{}\" is missing the folder \"{}\", which holds the runtime library.\nSuggestion: Add \
         \"include\": {{ \"$path\": \"runtime\" }} to ReplicatedStorage, or change the folder with --includePath.",
        fixture.game.join("default.project.json").display(),
        fixture.game.join("runtime").display()
    );
    assert_eq!(fixture.build(&["-i", "runtime"]), (1, text_error(&expected)));
    assert!(fixture.files("runtime").is_empty() && fixture.files("out").is_empty());

    let project = std::fs::read_to_string(fixture.game.join("default.project.json")).unwrap();
    std::fs::write(
        fixture.game.join("alt.project.json"),
        project.replace("\"$path\": \"include\"", "\"$path\": \"runtime\""),
    )
    .unwrap();
    assert_eq!(fixture.build(&["-i", "runtime", "--rojo", "alt.project.json"]), (0, String::new()));
    assert_eq!(fixture.files("runtime"), ["Promise.luau", "RuntimeLib.luau"]);
    assert!(fixture.files("include").is_empty());
}

/// A runtime library in a place that not every script reaches: where it is, and what to move.
#[test]
fn a_runtime_library_out_of_reach_is_an_error() {
    let Some(node_modules) = node_modules() else { return };
    let fixture = Fixture::new("reach", &node_modules);
    let rojo = fixture.game.join("default.project.json");
    let project = std::fs::read_to_string(&rojo).unwrap();
    for (service, reason) in [
        ("ServerStorage", "clients can't reach"),
        ("StarterGui", "the server can't reach"),
        ("PluginDebugService", "scripts in other places can't reach"),
    ] {
        std::fs::write(&rojo, project.replace("ReplicatedStorage", service)).unwrap();
        let expected = format!(
            "The Rojo project \"{}\" puts the runtime library in {service}.rbxts_include, which {reason}.\nSuggestion: \
             Move \"include\": {{ \"$path\": \"include\" }} to ReplicatedStorage.",
            rojo.display()
        );
        assert_eq!(fixture.build(&[]), (1, text_error(&expected)));
    }
}

/// The output directory is cleaned after a build, so nothing in it may be the user's: not the Rojo project, not the
/// runtime folder they keep themselves, and no link to somewhere else.
#[test]
fn what_the_clean_would_delete_is_an_error() {
    let Some(node_modules) = node_modules() else { return };
    let fixture = Fixture::new("deployment", &node_modules);
    let project = std::fs::read_to_string(fixture.game.join("default.project.json")).unwrap();
    std::fs::create_dir_all(fixture.game.join("out/include")).unwrap();

    let inside = fixture.game.join("out").join("game.project.json");
    std::fs::write(&inside, project.replace("out/", "").replace("\"include\"", "\"../include\"")).unwrap();
    let outside = |what: &str, path: &Path| {
        let path = path.display();
        text_error(&format!(
            "Move {what} \"{path}\" outside all compiler output directories (outDir and declarationDir)."
        ))
    };
    let expected = outside("the selected Rojo project", &inside);
    assert_eq!(fixture.build(&["--rojo", "out/game.project.json"]), (1, expected));
    std::fs::remove_file(&inside).unwrap();

    let include = fixture.game.join("out").join("include");
    std::fs::write(include.join("RuntimeLib.luau"), "return {}\n").unwrap();
    std::fs::write(
        fixture.game.join("default.project.json"),
        project.replace("\"$path\": \"include\"", "\"$path\": \"out/include\""),
    )
    .unwrap();
    let expected = outside("the --noInclude runtime folder (includePath)", &include);
    assert_eq!(fixture.build(&["--noInclude", "-i", "out/include"]), (1, expected));
    // a runtime folder the build writes itself can be there
    assert_eq!(fixture.build(&["-i", "out/include"]), (0, String::new()));

    let linked = fixture.game.join("out").join("linked");
    std::fs::create_dir_all(fixture.root.join("elsewhere")).unwrap();
    rbxts_test_support::link_dir(&linked, &fixture.root.join("elsewhere"));
    let expected = text_error(&format!(
        "Remove the symbolic link or junction \"{}\" from the compiler output (outDir or declarationDir) before building.",
        linked.display()
    ));
    assert_eq!(fixture.build(&["-i", "out/include"]), (1, expected));
    rbxts_test_support::unlink_dir(&linked);
}

/// An output folder that is a link (to another drive, a RAM disk) is cleaned like any other. One that leads to the
/// sources, which the clean would delete, is an error.
#[test]
fn a_linked_output_folder_is_cleaned() {
    let Some(node_modules) = node_modules() else { return };
    let fixture = Fixture::new("linked-out", &node_modules);
    let out = fixture.game.join("out");
    std::fs::create_dir_all(fixture.root.join("disk/old")).unwrap();
    std::fs::write(fixture.root.join("disk/old/deleted.server.luau"), "").unwrap();
    rbxts_test_support::link_dir(&out, &fixture.root.join("disk"));
    assert_eq!(fixture.build(&[]), (0, String::new()));
    let extra = fixture.game.join("src/server/extra.server.ts");
    std::fs::write(&extra, "print(1);\n").unwrap();
    assert_eq!(fixture.build(&[]), (0, String::new()));
    assert!(fixture.root.join("disk/server/extra.server.luau").is_file());
    std::fs::remove_file(&extra).unwrap();
    assert_eq!(fixture.build(&[]), (0, String::new()));
    assert_eq!(fixture.files("out"), ["server/main.server.luau", "shared/greet.luau"]);
    assert!(!fixture.root.join("disk/old").exists());
    rbxts_test_support::unlink_dir(&out);

    rbxts_test_support::link_dir(&out, &fixture.game.join("src"));
    let tsconfig = std::fs::read_to_string(fixture.game.join("tsconfig.json")).unwrap();
    std::fs::write(fixture.game.join("tsconfig.json"), tsconfig.replacen('{', "{ \"include\": [\"src\"],", 1)).unwrap();
    let expected = text_error(&format!(
        "Output directory \"{}\" contains source directory \"{}\".",
        out.display(),
        fixture.game.join("src").display()
    ));
    assert_eq!(fixture.build(&[]), (1, expected));
    assert!(fixture.game.join("src/server/main.server.ts").is_file());
    rbxts_test_support::unlink_dir(&out);
}

/// Links among the sources that lead nowhere (Emacs makes one for an unsaved file) or back are left out.
#[cfg(unix)]
#[test]
fn links_to_nowhere_and_back_are_skipped() {
    use std::os::unix::fs::symlink;
    let Some(node_modules) = node_modules() else { return };
    let fixture = Fixture::new("dead-ends", &node_modules);
    let at = |path: &str| fixture.game.join("src").join(path);
    symlink("me@host.123", at("shared/.#data.luau")).unwrap();
    symlink("nothing", at("shared/nothing")).unwrap();
    symlink(".", at("shared/loop")).unwrap();
    symlink("..", at("up")).unwrap();
    std::fs::create_dir_all(at("a")).unwrap();
    std::fs::create_dir_all(at("b")).unwrap();
    std::fs::write(at("a/a.txt"), "").unwrap();
    std::fs::write(at("b/b.txt"), "").unwrap();
    symlink("../b", at("a/to_b")).unwrap();
    symlink("../a", at("b/to_a")).unwrap();
    assert_eq!(fixture.build(&[]), (0, String::new()));
    assert_eq!(
        fixture.files("out"),
        ["a/a.txt", "a/to_b/b.txt", "b/b.txt", "b/to_a/a.txt", "server/main.server.luau", "shared/greet.luau"]
    );
}

#[test]
fn errors_write_nothing_and_print_as_roblox_ts() {
    let Some(node_modules) = node_modules() else { return };
    let fixture = Fixture::new("errors", &node_modules);
    std::fs::write(fixture.game.join("src/shared/bad.ts"), "const x: number = \"nope\";\nexport = x;\n").unwrap();
    let (code, stdout) = fixture.build(&[]);
    assert_eq!(code, 1);
    // tsc's pretty reporter: the diagnostic, then a blank line, then tsc's summary, with LF line ends
    assert_eq!(
        stdout,
        "\u{1b}[96msrc/shared/bad.ts\u{1b}[0m:\u{1b}[93m1\u{1b}[0m:\u{1b}[93m7\u{1b}[0m - \u{1b}[91merror\u{1b}[0m\
         \u{1b}[90m TS2322: \u{1b}[0mType 'string' is not assignable to type 'number'.\n\n\
         \u{1b}[7m1\u{1b}[0m const x: number = \"nope\";\n\
         \u{1b}[7m \u{1b}[0m \u{1b}[91m      ~\u{1b}[0m\n\n\
         \nFound 1 error in src/shared/bad.ts\u{1b}[90m:1\u{1b}[0m\n\n"
    );
    // rbxts-rs: nothing is written by a failed build (roblox-ts copies the include folder before compiling)
    assert!(fixture.files("include").is_empty() && fixture.files("out").is_empty());
}

#[test]
fn command_line_parity() {
    let Some(node_modules) = node_modules() else { return };
    let fixture = Fixture::new("cli", &node_modules);
    let tsconfig = fixture.game.join("tsconfig.json").to_string_lossy().into_owned();
    assert_eq!(fixture.run(&fixture.root, &["-p", "game"]), (0, String::new()));
    assert_eq!(fixture.run(&fixture.root, &["build", "-p", &tsconfig]), (0, String::new()));
    assert_eq!(fixture.build(&["--optimizedLoops", "--allowCommentDirectives"]), (0, String::new()));
    // a folder without a tsconfig finds the one above it, as `ts.findConfigFile`
    assert_eq!(fixture.build(&["-p", "src"]), (0, String::new()));
    // `-p` without a value is the working directory
    assert_eq!(fixture.build(&["-p"]), (0, String::new()));

    // no tsconfig.json here or above: a `CLIError`, without a summary
    let elsewhere = fixture.root.join("elsewhere");
    std::fs::create_dir_all(&elsewhere).unwrap();
    if !elsewhere.ancestors().any(|dir| dir.join("tsconfig.json").exists()) {
        let unable = format!(
            "\u{1b}[91merror\u{1b}[0m\u{1b}[90m TS roblox-ts: \u{1b}[0mUnable to find a tsconfig.json in \"{}\" or in a \
             folder above it.\n",
            elsewhere.display()
        );
        assert_eq!(fixture.run(&elsewhere, &[]), (1, unable));
    }

    // yargs's errors: the message alone
    assert_eq!(fixture.build(&["--bogus"]), (1, "Unknown argument: bogus\n".to_owned()));
    assert_eq!(fixture.build(&["stray"]), (1, "Unknown argument: stray\n".to_owned()));
    assert_eq!(
        fixture.build(&["--type", "place"]),
        (
            1,
            "Invalid values:\n  Argument: type, Given: \"place\", Choices: \"game\", \"model\", \"package\"\n"
                .to_owned()
        )
    );
}

/// An outDir override (parity runs, the harness) with the include folder inside the outDir: every build writes it
/// under the override and the clean keeps it there, build after build; nothing reaches the project's own outDir.
#[test]
fn override_keeps_include_across_builds() {
    let Some(node_modules) = node_modules() else { return };
    let fixture = Fixture::new("override", &node_modules);
    let tsconfig = std::fs::read_to_string(fixture.game.join("tsconfig.json")).unwrap();
    std::fs::write(
        fixture.game.join("tsconfig.json"),
        tsconfig.replacen(
            "\"compilerOptions\": {",
            "\"rbxts\": { \"includePath\": \"out/include\" },\n\t\"compilerOptions\": {",
            1,
        ),
    )
    .unwrap();
    let project = std::fs::read_to_string(fixture.game.join("default.project.json")).unwrap();
    std::fs::write(
        fixture.game.join("default.project.json"),
        project.replace("\"$path\": \"include\"", "\"$path\": \"out/include\""),
    )
    .unwrap();
    let elsewhere = fixture.root.join("X");
    let cwd = fixture.game.to_string_lossy().into_owned();
    let out_dir = elsewhere.to_string_lossy().into_owned();
    for build in 1..=4 {
        let (cwd, out_dir) = (cwd.clone(), out_dir.clone());
        let report = std::thread::Builder::new()
            .stack_size(rbxts_project::STACK_SIZE)
            .spawn(move || {
                rbxts_transform::compile_project(&rbxts_transform::CompileOptions {
                    tsconfig: "tsconfig.json".into(),
                    cwd,
                    project_options: rbxts_project::ProjectOptionLayer::default(),
                    out_dir_override: Some(out_dir),
                    write_partial: false,
                    no_write: false,
                    checkers: None,
                })
            })
            .unwrap()
            .join()
            .unwrap();
        assert!(!report.has_errors(), "build {build}: {:?}", report.fatal);
        let mut files: Vec<String> = Vec::new();
        let mut stack = vec![elsewhere.clone()];
        while let Some(directory) = stack.pop() {
            for entry in std::fs::read_dir(&directory).unwrap().flatten() {
                if entry.file_type().unwrap().is_dir() {
                    stack.push(entry.path());
                } else {
                    files.push(entry.path().strip_prefix(&elsewhere).unwrap().to_string_lossy().replace('\\', "/"));
                }
            }
        }
        files.sort();
        assert_eq!(
            files,
            ["include/Promise.luau", "include/RuntimeLib.luau", "server/main.server.luau", "shared/greet.luau"],
            "build {build}"
        );
        assert!(!fixture.game.join("out").exists(), "build {build} wrote into the project's outDir");
    }
}
