//! What `rbxtsc` says about a project that it cannot build: the tsconfig, the Rojo project, the command line. Printed
//! plain, as an agent reads it, on copies of `tests/fixtures/include_game`.

use std::path::{Path, PathBuf};
use std::process::{Command, Stdio};

use rbxts_test_support::{TempDir, copy_dir, node_modules_or_skip};

struct Project {
    root: TempDir,
}

impl Project {
    fn new(name: &str) -> Option<Project> {
        let node_modules = node_modules_or_skip(&format!("project_errors::{name}"))?;
        let mut root = TempDir::new(&format!("project-errors-{name}"));
        copy_dir(&Path::new(env!("CARGO_MANIFEST_DIR")).join("tests/fixtures/include_game"), root.path());
        root.link("node_modules", &node_modules);
        Some(Project { root })
    }

    fn at(&self, path: &str) -> PathBuf {
        self.root.path().join(path)
    }

    fn write(&self, path: &str, text: impl AsRef<[u8]>) {
        std::fs::create_dir_all(self.at(path).parent().unwrap()).unwrap();
        std::fs::write(self.at(path), text).unwrap();
    }

    /// Changes the text of a file, which has to hold `from`.
    fn replace(&self, path: &str, from: &str, to: &str) {
        let text = std::fs::read_to_string(self.at(path)).unwrap();
        assert!(text.contains(from), "{path} has no {from}");
        self.write(path, text.replacen(from, to, 1));
    }

    /// The exit code and the output of `rbxtsc`, the project's folder written as `<dir>`.
    fn run(&self, args: &[&str]) -> (i32, String) {
        let mut command = Command::new(env!("CARGO_BIN_EXE_rbxtsc"));
        let output = command.args(args).current_dir(self.root.path()).env("NO_COLOR", "1").output().unwrap();
        let stderr = String::from_utf8_lossy(&output.stderr);
        assert!(stderr.is_empty(), "stderr: {stderr}");
        let mut stdout = String::from_utf8_lossy(&output.stdout).replace('\\', "/");
        // the folder of temporary files is a link on macOS, and where `A` and `a` are one file, some of TypeScript's
        // errors have the path in small letters
        for dir in [self.root.path().canonicalize().unwrap(), self.root.path().to_path_buf()] {
            let dir = dir.to_string_lossy().replace('\\', "/").replace("//?/", "");
            stdout = stdout.replace(&dir, "<dir>").replace(&dir.to_lowercase(), "<dir>");
        }
        (output.status.code().unwrap_or(-1), stdout)
    }

    /// A build that fails with this output, and writes nothing.
    fn fails(&self, args: &[&str], expected: &str) {
        assert_eq!(self.run(args), (1, format!("{expected}\n")));
        assert!(!self.at("out").exists());
    }
}

/// `extends` that leads back to the same tsconfig, once a stack overflow after 6 GB.
#[test]
fn a_tsconfig_that_extends_itself() {
    let Some(project) = Project::new("circular") else { return };
    project.replace("tsconfig.json", "{", "{\n\t\"extends\": \"./base.json\",");
    project.write("base.json", "{ \"extends\": [\"./tsconfig.json\"] }");
    project.fails(
        &[],
        "error TS18000: Circularity detected while resolving configuration: <dir>/tsconfig.json -> \
         <dir>/base.json -> <dir>/tsconfig.json",
    );
}

/// Errors of the tsconfig itself: where they are and what is wrong, not that the option is missing.
#[test]
fn tsconfig_errors_have_a_place() {
    let Some(project) = Project::new("tsconfig") else { return };
    let tsconfig = std::fs::read_to_string(project.at("tsconfig.json")).unwrap();
    for (from, to, error) in [
        (
            "\"outDir\": \"out\"",
            "\"outDir\": 5",
            "(15,13): error TS5024: Compiler option 'outDir' requires a value of type string.",
        ),
        ("\"strict\": true,", "\"strict\": true", "(11,3): error TS1005: ',' expected."),
        ("\"strict\": true", "'strict': true", "(10,3): error TS1327: String literal with double quotes expected."),
        ("\"strict\"", "\"strcit\"", "(10,3): error TS5025: Unknown compiler option 'strcit'. Did you mean 'strict'?"),
    ] {
        project.replace("tsconfig.json", from, to);
        project.fails(&[], &format!("tsconfig.json{error}"));
        project.write("tsconfig.json", &tsconfig);
    }
    // in a config that it extends
    project.write("base.json", "{ \"compilerOptions\": { \"strict\": true \"noLib\": true } }");
    project.replace("tsconfig.json", "{", "{\n\t\"extends\": \"./base.json\",");
    project.fails(&[], "base.json(1,39): error TS1005: ',' expected.");
}

/// `module` and `moduleResolution` as roblox-ts wants them, which TypeScript 7 cannot do.
#[test]
fn module_options_of_roblox_ts() {
    let Some(project) = Project::new("module") else { return };
    let invalid = "error TS roblox-ts: Invalid \"tsconfig.json\" configuration!\n\
                   https://github.com/juztripper/agent-blox-compiler/blob/main/docs/upgrading.md#2-change-tsconfigjson\n\
                   - \"module\" must be \"preserve\", and \"moduleResolution\" must be \"bundler\"\n";
    project.replace("tsconfig.json", "\"preserve\"", "\"commonjs\"");
    project.fails(&[], invalid);
    project.replace("tsconfig.json", "\"bundler\"", "\"node\"");
    let removed = "tsconfig.json(5,23): error TS5108: Option 'moduleResolution=node10' has been removed. Please remove \
                   it from your configuration.";
    project.fails(&[], &format!("{removed}\n{invalid}"));
}

/// Compiler types that are not part of the program: which tsconfig leaves them out, and what to add. Not the thousands
/// of errors that follow, and not the advice to update a package that is not even looked at.
#[test]
fn missing_compiler_types() {
    let Some(project) = Project::new("types") else { return };
    let types = "\"types\": [\"types\", \"compiler-types\"]";
    let suggestion = format!(
        "Suggestion: Set {types} in its \"compilerOptions\", with any other package of \"typeRoots\" whose globals the \
         project uses."
    );
    let expected = |what: &str| {
        format!("error TS roblox-ts: The types of roblox-ts are missing: \"<dir>/tsconfig.json\" {what}.\n{suggestion}")
    };
    project.replace("tsconfig.json", types, "\"types\": []");
    project.fails(&[], &expected("does not name \"compiler-types\" in its \"types\""));
    project.replace("tsconfig.json", "\n\t\t\"types\": [],", "");
    let none = "has no \"types\", and TypeScript 7 no longer loads the packages of \"typeRoots\" on its own";
    project.fails(&[], &expected(none));

    // no packages at all: a clone without an install
    project.replace("tsconfig.json", "\"typeRoots\"", &format!("{types},\n\t\t\"typeRoots\""));
    project.replace("tsconfig.json", "node_modules/@rbxts", "other/node_modules/@rbxts");
    project.fails(
        &[],
        "error TS roblox-ts: Invalid \"tsconfig.json\" configuration!\n\
         https://github.com/juztripper/agent-blox-compiler/blob/main/docs/upgrading.md#2-change-tsconfigjson\n\
         - \"typeRoots\" lead to no folder. Install the project's packages (npm install), so that there is \
         <dir>/other/node_modules/@rbxts\n",
    );
}

/// Without input files (a misspelled folder, a project that only has Luau so far) there are no types either.
#[test]
fn a_project_without_files() {
    let Some(project) = Project::new("empty") else { return };
    std::fs::remove_dir_all(project.at("src")).unwrap();
    project.write("src/shared/old.luau", "return 1");
    project.fails(
        &[],
        "error TS18003: No inputs were found in config file '<dir>/tsconfig.json'. Specified 'include' paths were \
         '[\"**/*\"]' and 'exclude' paths were '[\"<dir>/out\"]'.",
    );
}

/// PowerShell's `>` writes UTF-16.
#[test]
fn a_tsconfig_in_utf_16() {
    let Some(project) = Project::new("utf-16") else { return };
    let text = std::fs::read_to_string(project.at("tsconfig.json")).unwrap();
    let bytes: Vec<u8> = std::iter::once(0xFEFF).chain(text.encode_utf16()).flat_map(u16::to_le_bytes).collect();
    project.write("tsconfig.json", bytes);
    assert_eq!(project.run(&[]), (0, String::new()));
}

/// `rbxtsc | head`: what is printed after nothing reads it any more is lost, and that is all.
#[test]
fn output_that_nobody_reads() {
    let Some(project) = Project::new("closed-pipe") else { return };
    let line = "const a: number = \"text\";\n".repeat(4000);
    project.write("src/shared/bad.ts", format!("{{ {line} }}\nexport {{}};\n"));
    let mut command = Command::new(env!("CARGO_BIN_EXE_rbxtsc"));
    command.current_dir(project.root.path()).env("NO_COLOR", "1").stdout(Stdio::piped()).stderr(Stdio::piped());
    let mut child = command.spawn().unwrap();
    drop(child.stdout.take());
    let output = child.wait_with_output().unwrap();
    assert_eq!(output.status.code(), Some(1));
    assert_eq!(String::from_utf8_lossy(&output.stderr), "");
}

/// A `-p` that leads nowhere built the project in the folder above it.
#[test]
fn a_project_path_that_does_not_exist() {
    let Some(project) = Project::new("path") else { return };
    for path in ["nothing", "tsconfig.tpyo.json", "src/nothing"] {
        let expected = format!("error TS roblox-ts: There is no file or folder \"<dir>/{path}\" to build.");
        project.fails(&["-p", path], &expected);
    }
}

/// Types from before `vector` had methods. Nothing can call what they don't declare, so there is nothing to refuse.
#[test]
fn an_older_rbxts_types_builds() {
    let Some(node_modules) = node_modules_or_skip("project_errors::an_older_rbxts_types_builds") else { return };
    let root = TempDir::new("project-errors-older-types");
    copy_dir(&Path::new(env!("CARGO_MANIFEST_DIR")).join("tests/fixtures/include_game"), root.path());
    copy_dir(&node_modules.join("@rbxts/types"), &root.path().join("node_modules/@rbxts/types"));
    copy_dir(&node_modules.join("@rbxts/compiler-types"), &root.path().join("node_modules/@rbxts/compiler-types"));
    let project = Project { root };
    let methods = "node_modules/@rbxts/types/include/macro_math.d.ts";
    let text = std::fs::read_to_string(project.at(methods)).unwrap();
    let vector = text.find("interface vector {").expect("the methods of `vector`");
    project.write(methods, text[..vector].trim_end_matches("declare "));
    project.write("src/math.ts", "export const sum = (a: Vector3, b: Vector3) => a.add(b);\n");
    assert_eq!(project.run(&[]), (0, String::new()));
    let luau = std::fs::read_to_string(project.at("out/math.luau")).unwrap();
    assert!(luau.contains("return a + b"), "{luau}");
}

/// TypeScript doesn't check the names in JavaScript, so the transform meets those that nothing declares.
#[test]
fn an_unknown_name_in_a_javascript_file() {
    let Some(project) = Project::new("javascript") else { return };
    project.replace("tsconfig.json", "\"strict\": true", "\"allowJs\": true, \"strict\": true");
    project.write("src/plain.js", "print(1);\nconsole.log(1);\n");
    project.fails(
        &[],
        "src/plain.js(2,1): error TS roblox-ts: Cannot find this name! TypeScript does not check JavaScript files.\n\
         Suggestion: Rename the file to `.ts`.",
    );
}
