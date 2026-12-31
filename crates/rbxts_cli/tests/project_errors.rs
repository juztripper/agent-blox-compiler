//! What `rbxtsc` says about a project that it cannot build: the tsconfig, the Rojo project, the command line. Printed
//! plain, as an agent reads it, on copies of `tests/fixtures/include_game`.

use std::path::{Path, PathBuf};
use std::process::Command;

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
        let stdout = String::from_utf8_lossy(&output.stdout).replace('\\', "/");
        let dir = self.root.path().to_string_lossy().replace('\\', "/");
        (output.status.code().unwrap_or(-1), stdout.replace(&dir, "<dir>"))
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
        "error TS roblox-ts: Circularity detected while resolving configuration: <dir>/tsconfig.json -> \
         <dir>/base.json -> <dir>/tsconfig.json",
    );
}
