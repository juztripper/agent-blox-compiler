//! What a build with errors reports beside plugins (`tests/fixtures/forwarding`): each case of `cases/<case>` built with
//! the probe in its fail mode, plain (`probe-fail`) and forwarding checker diagnostics as Flamework's does
//! (`probe-fail-forward`), compared with `expected/<case>-leave.txt` and `expected/<case>-forward.txt`
//! (`RBXTS_RS_FIXTURE_UPDATE=1` writes them).
//!
//! Every error is there: the checker's, and roblox-ts's and the plugins' of each file that the checker passed. A
//! forwarding plugin may explain the checker's (c10). An error of the compiler options (c11, c13 to c16:
//! `declarationDir` without `declaration`) is reported alone, as `tsc` does. A case's own `tsconfig.json` replaces the
//! fixture's. Errors in a package's declaration file (c12, under `packages`, copied into `node_modules` beside the
//! roblox-ts types) fail no build.

use std::path::Path;

use rbxts_project::{ProjectOptionLayer, STACK_SIZE};
use rbxts_test_support::{TempDir, copy_dir, node_modules_or_skip, update_expected};
use rbxts_transform::{CompileOptions, PluginOptions, compile_project_with};
use tsrs_compiler::sort_and_deduplicate_diagnostics;

/// The stdout `rbxtsc build` prints for case `case` built with the test plugin `plugin` (`None`: without plugins), as
/// `Cli` prints it.
fn stdout_of(case: &str, plugin: Option<&str>) -> Option<String> {
    let node_modules = node_modules_or_skip(&format!("forwarding::{case}"))?;
    let fixture = Path::new(env!("CARGO_MANIFEST_DIR")).join("tests/fixtures/forwarding");
    let mut root = TempDir::new(&format!("forwarding-{case}-{}", plugin.unwrap_or("none")));
    for name in ["src", "tsconfig.json", "default.project.json", "package.json"] {
        let from = fixture.join(name);
        if from.is_dir() {
            copy_dir(&from, &root.path().join(name));
        } else {
            std::fs::copy(&from, root.path().join(name)).unwrap();
        }
    }
    let case_dir = fixture.join("cases").join(case);
    copy_dir(&case_dir.join("src"), &root.path().join("src"));
    if case_dir.join("tsconfig.json").exists() {
        std::fs::copy(case_dir.join("tsconfig.json"), root.path().join("tsconfig.json")).unwrap();
    }
    if case_dir.join("packages").exists() {
        copy_dir(&case_dir.join("packages"), &root.path().join("node_modules"));
        for package in ["@rbxts/types", "@rbxts/compiler-types"] {
            root.link(&format!("node_modules/{package}"), &node_modules.join(package));
        }
    } else {
        root.link("node_modules", &node_modules);
    }
    let cwd = root.path().to_string_lossy().into_owned();
    let plugins: Vec<_> = plugin.into_iter().map(|plugin| rbxts_test_plugins::by_name(plugin).unwrap()).collect();
    let mut failed = true;
    let text = std::thread::scope(|scope| {
        std::thread::Builder::new()
            .stack_size(STACK_SIZE)
            .spawn_scoped(scope, || {
                let options = CompileOptions {
                    tsconfig: "tsconfig.json".into(),
                    cwd: cwd.clone(),
                    project_options: ProjectOptionLayer::default(),
                    out_dir_override: None,
                    write_partial: false,
                    no_write: false,
                    checkers: None,
                };
                let report =
                    compile_project_with(&options, &PluginOptions { plugins: &plugins, ..PluginOptions::default() });
                assert!(report.fatal.is_empty(), "{case} {plugin:?}: {:?}", report.fatal);
                failed = report.has_errors();
                // as `print_report`: sorted and deduplicated, each as tsc's pretty reporter prints it
                let mut diagnostics = report.diagnostics.clone();
                for file in &report.files {
                    diagnostics.extend(file.diagnostics.iter().copied());
                }
                sort_and_deduplicate_diagnostics(&diagnostics)
                    .into_iter()
                    .map(|d| format!("{}\n", rbxts_cli::format_diagnostic(d, &cwd)))
                    .collect::<String>()
            })
            .unwrap()
            .join()
            .unwrap()
    });
    assert_eq!(root.path().join("out").exists(), !failed, "{case} {plugin:?}: written unless it failed");
    Some(text)
}

/// `ours` as `expected/<name>` has it.
fn assert_as_expected(ours: &str, name: &str) {
    let path = Path::new(env!("CARGO_MANIFEST_DIR")).join("tests/fixtures/forwarding/expected").join(name);
    if !update_expected(&path, ours.as_bytes()) {
        assert_eq!(ours, std::fs::read_to_string(path).unwrap(), "{name}");
    }
}

#[test]
fn every_error_is_reported_with_and_without_forwarding() {
    for case in ["c1", "c2", "c3", "c4", "c5", "c6", "c7", "c8", "c9", "c10"] {
        for (plugin, mode) in [("probe-fail", "leave"), ("probe-fail-forward", "forward")] {
            let Some(ours) = stdout_of(case, Some(plugin)) else {
                return;
            };
            assert_as_expected(&ours, &format!("{case}-{mode}.txt"));
        }
    }
}

/// An error of the compiler options, beside whatever the files and the plugins have.
#[test]
fn a_tsconfig_error_is_reported_alone() {
    for case in ["c11", "c13", "c14", "c15", "c16"] {
        for plugin in [None, Some("probe-fail"), Some("probe-fail-forward")] {
            let Some(ours) = stdout_of(case, plugin) else {
                return;
            };
            assert_as_expected(&ours, "tsconfig-error.txt");
        }
    }
}

/// Errors in a package's declaration file alone: no file fails, with or without plugins, as in roblox-ts.
#[test]
fn errors_in_a_package_declaration_fail_no_file() {
    for plugin in [None, Some("probe-fail"), Some("probe-fail-forward")] {
        let Some(ours) = stdout_of("c12", plugin) else {
            return;
        };
        assert!(!ours.contains("error"), "{plugin:?}: {ours}");
    }
}
