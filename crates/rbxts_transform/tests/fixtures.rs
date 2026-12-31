//! The hand-written transform fixtures (`tests/fixtures/<area>`) against stock roblox-ts's output for them.
//!
//! A fixture is a roblox-ts project without `node_modules` (`src`, `tsconfig.json`, `default.project.json`, …) and
//! `expected/`, the Luau rbxts-rs must produce: stock roblox-ts's output (roblox-ts master on TypeScript
//! 5), except where a fixture's notes say otherwise. In all of them, generators, loops over them, `throw` of a caught
//! value and `try` are rbxts-rs's (docs/differences.md). The test copies the
//! project (everything but `expected*/`) to a temporary directory, links in a `node_modules`, builds it and checks:
//! - every output equals its `expected/` file byte for byte, and every `expected/` file is produced;
//! - the build reports nothing: no diagnostic of any category (checker, setup or transform), no warning, no fatal
//!   error, no unsupported kind, no internal error. A fixture has no expected diagnostics. As with stock roblox-ts,
//!   diagnostics in declaration files under `src` are not reported, so a fixture can't test them.
//!
//! The shared `node_modules` (with `@rbxts/compiler-types`, `@rbxts/types`, `@rbxts/testez` and `@rbxts/services`) is
//! `RBXTS_RS_FIXTURE_NODE_MODULES` when set (a path that lacks the packages fails the test), else
//! `tools/test-packages/node_modules`, which `just setup` installs. Without one the test is skipped and says so on the terminal
//! (outside the captured output), and passes, unless `RBXTS_RS_FIXTURE_REQUIRE=1` or `CI` is set: then it fails.
//!
//! A fixture's copy links the shared `node_modules` in as its `node_modules`, or, with a `links.json`, makes the
//! links that describes, in each of its layouts (see [`check`]). A linked `@rbxts/types` counts as `@rbxts/types`
//! (`is_in_rbxts_types` also tests its real path, where stock roblox-ts counts no Roblox type), so `expected/` is stock
//! roblox-ts's output with a real `node_modules`.
//!
//! - `binding`: destructuring in declarations (`export let` and hoisted names included), parameters (rest tuples
//!   too) and assignments (optimized, nested, below a rest element, used as values), over arrays, tuples, LuaTuple
//!   calls, strings, sets, maps, iterable functions, generators and `SharedTable`; computed, string and numeric keys
//!   on strings and arrays; patterns in class constructors and methods. A hole in an optimized LuaTuple assignment
//!   declares its temporary (`local _`), which stock roblox-ts leaves a global (the `stockfix` fixture).
//! - `classes`: class declarations and expressions, constructors (parameter properties, property initializers,
//!   `super` calls), methods with unusual names, static members and blocks, `this` in static members, hoisting,
//!   default exports, and every kind of decorator.
//! - `export_order`: export tables (functions, classes, enums, aliases, destructured and default exports, a namespace,
//!   `export *`) in TypeScript 5's order, which binds a block's function declarations first.
//! - `overload_this`: a function expression argument of an overloaded call, whose `this` (and so `self`) is TypeScript
//!   5's: the first overload it is checked against in full, which may then be rejected. Also with an arrow argument
//!   before it, generic overloads, a spread argument, type arguments, an optional chain, an object literal method in
//!   another argument and `new` with construct overloads (`expected/` is stock's).
//! - `base_url_as_paths`: a project stock built with `baseUrl` and `paths`, moved to TypeScript 7 (which removed
//!   `baseUrl`): its `paths` relative to the tsconfig, and `"*"` for the names `baseUrl` resolved; a declaration
//!   build, checked as the written output tree (`expected/` is stock `rbxtsc build`'s `out` with `baseUrl`).
//! - `root_dirs`: `rootDirs` (`src/a`, `src/b`) with the `rootDir` (`src`) TypeScript 7 asks for (stock built it
//!   without, from the common source directory), a declaration build: the written output tree (`expected/` is
//!   stock `rbxtsc build`'s `out`).
//! - `declarations`: a package with `declaration` and `declarationMap`: the `.d.ts` / `.d.ts.map` of each source
//!   (`paths` specifiers rewritten to relative ones, a `types` reference directive to `@rbxts/types`), a declaration
//!   file under `src` printed again as an asset, a Luau asset. Checked as a written output tree; its maps are
//!   TypeScript 7's (see its tsconfig).
//! - `contextual_this`: function expressions and object literal methods in slots whose signature has a `this`
//!   parameter (TypeScript 5 gives them its contextual `this`), next to arrows, `this` users and `this: void` slots
//!   (`thisVoid.ts`: object literal methods there are callbacks, where TypeScript 7 alone reports a method).
//! - `exprs`: conditional expressions, `||=` / `&&=` / `??=`, `yield` and `yield*`, `delete`, `await`, tagged
//!   templates, `import()`, mixed edge cases, and a server script importing the modules. A tagged template's
//!   cooked backslash is escaped (`'back\\slash'`), where stock roblox-ts writes it bare (the `stockfix` fixture).
//! - `json`: JSON modules (`resolveJsonModule`): default, namespace, named and dynamic imports, a JSON file outside
//!   the root dirs (imported at its Rojo-mapped source path), and one nothing imports. The only fixture checked as a
//!   written output tree ([`check_tree`]): its JSON files are assets, copied as they are (`cfg/crlf.json` keeps its
//!   CRLF line ends; `.gitattributes` keeps them in the checkout).
//! - `jsx`: JSX elements, attributes (string, boolean, namespaced, with prerequisites), spread props (first, later,
//!   possibly undefined, conditional), fragments, keyed, conditional, mapped and spread children, JSX text whitespace
//!   and entities, `@jsx` / `@jsxFrag` pragmas, and the JSX factory import kept alive when only JSX uses it. Two
//!   lines are rbxts-rs's, not stock's (the `stockfix` fixture): `<_Inner />` is the component, not a host string, and
//!   an attribute string's backslash is a backslash (`"a\\b"`).
//! - `junction`: static and dynamic imports of packages behind junctions (symlinks elsewhere): `@rbxts/services`
//!   in the shared `node_modules`, and `@rbxts/greeter` (the fixture's `packages/greeter`) outside any
//!   `node_modules`, with either the packages or the whole `node_modules` linked. Imports keep their `node_modules`
//!   paths.
//! - `junction_relative_dependency`: a package imported by relative path while also linked into `node_modules` as a
//!   dependency: the import keeps the package's own path.
//! - `junction_two_links`: two links to one package: each import goes through the link that it names.
//! - `junction_workspace`: a bun / pnpm isolated workspace (`packages/game` and its sibling `packages/core`, both
//!   linking `@rbxts/services` from `node_modules/.store`): imports go through game's own link.
//! - `hoisted_workspace`: a workspace with its packages in the root's `node_modules`, which the game's `typeRoots` name:
//!   as bun and npm install it (`hoisted`), and with pnpm's links in each project beside them (`linked`). roblox-ts
//!   refuses both, so `expected/` is rbxts-rs's. `preserved_links_workspace`: the same with `preserveSymlinks`, where a
//!   package is first met through another package's link.
//! - `junction_roblox_types`: Roblox types through a linked `node_modules`, `@rbxts` scope, each package, and a pnpm
//!   store: possibly-undefined call arguments of Roblox functions keep their parentheses (a void call, a `Callback`
//!   call: `tonumber((f()))`), and Roblox builtins (`string.char`, `SetAttribute`) stay stable lookups for the
//!   evaluation order, as with a real `node_modules` (stock roblox-ts, which tests the real path against the link
//!   path, counts none through a link).
//! - `literals`: object and array literals, methods in object literals, spread in objects, arrays and calls, every
//!   iterable kind an array spread accepts.
//! - `loops`: numeric `for` loops under `--optimizedLoops` and the `while` fallback (copies of captured loop
//!   variables, finalizers before `continue`), every for-of loop builder and `$range`, `while`, `do`-`while`, and
//!   `continue` / `break` inside `try` in loops, roblox-ts's `loop.spec.ts` (destructured loop variables
//!   included), and parenthesized `for` initializers and incrementors (value-less ones, which crash stock roblox-ts,
//!   are dropped). Two iterators end with `return nil`, where stock roblox-ts writes `unpack(nil)` (the `stockfix`
//!   fixture).
//! - `luau_o2`: shapes of stock's output that Luau's `--!optimize 2` runs otherwise than JavaScript (a fast call's
//!   local argument a later argument reassigns through a closure, by design; a numeric `for` from a `-0` start;
//!   docs/tsrs.md, "Luau behaviour that roblox-ts output can meet"). rbxts-rs emits them as stock does: `expected/` is
//!   stock's output.
//! - `macros`: every call, identifier, constructor and property-call macro, as values and statements, on optional
//!   chains and with evaluation-order cases.
//! - `midsolution`: project references through a solution config in the middle of the graph (`projects/group`, only
//!   references): its written `out` tree (maps TypeScript 7's, `expected-ts5/` keeps stock's), and with an error in
//!   the deepest project or in one branch ([`midsolution_errors`]: the failure blocks every project above it).
//! - `project_references`: TypeScript project references (a root, `projects/shared` and `projects/common`, both
//!   `composite` with a `declarationDir`): each project's written output tree (`expected/<outDir>`, build infos
//!   left out), imports across the reference boundary included.
//! - `stmts`: enums (non-finite values too), namespaces, `switch`, and `try` / `throw` (roblox-ts tests' specs plus
//!   hand-written cases). `expected/` is stock roblox-ts's, except the infinities, which rbxts-rs writes as
//!   `math.huge`, and the `default` before a case in `switches`, which rbxts-rs lowers so that the case still runs (the
//!   `stockfix` fixture). The export tables list the exported functions first, as TypeScript 5 binds them. Its
//!   tsconfig turns on `allowCommentDirectives` (for `@ts-expect-error` in enums).
//! - `stockfix`: the roblox-ts bugs rbxts-rs fixes (each source file names its bug). `expected/` is rbxts-rs's output,
//!   which differs from stock roblox-ts's exactly by those fixes, and `runtime/check.luau` runs it with Lune (when
//!   `lune` is on the PATH) against JavaScript's results for the same calls (`runtime/<file>.luau`).
//!   `tests/error_fixtures/jsx_entity` holds an input stock roblox-ts crashes on, which rbxts-rs reports as errors
//!   (outside `tests/fixtures`, whose builds must succeed), and `tests/error_fixtures/unsupported` code that is
//!   refused, with the errors.
//!   `tests/error_fixtures/tuple_mistakes` the mistakes with a `LuaTuple` that stay errors,
//!   and `mixed_array_index` reads of what may be an array or not, which roblox-ts compiles for one of the two.
//! - `transform_order`: imports, a triple-slash reference, a module augmentation, an ambient module import, a
//!   module file augmenting that ambient module, pattern ambient modules and an ambient module shadowing a file, whose files roblox-ts transforms in another order than the program's; [`transform_order`] also checks that order
//!   (`order.txt`, stock roblox-ts's `getChangedSourceFiles`).
//! - `write_transformed`: `writeTransformedFiles` with a TypeScript transformer that changes nothing (`identity.cjs`,
//!   claimed by the `transformer` test plugin): each compiled file printed again beside its Luau. Without the
//!   transformer nothing is printed and old `.transformed.ts` files are cleaned
//!   ([`write_transformed_without_transformers`]).
//!
//! A fixture may name the `rbxts_test_plugins` plugins its builds register in a `plugins.json` (a list of names).

use std::io::Write as _;
use std::path::{Path, PathBuf};

use rbxts_plugin::erased::DynPlugin;
use rbxts_project::{ProjectOptionLayer, STACK_SIZE, flatten_diagnostic_message};
use rbxts_transform::{CompileOptions, CompileReport, PluginOptions, compile_project_with};
use tsrs_diagnostics::Category;

use rbxts_test_support::{copy_dir, link_dir, node_modules, update_expected};

/// Skips a fixture test without a `node_modules` ([`rbxts_test_support::skip`]).
fn skip(test: &str, why: &str) {
    rbxts_test_support::skip(&format!("fixtures::{test}"), why);
}

fn collect_files(base: &Path, dir: &Path, out: &mut Vec<String>) {
    for entry in std::fs::read_dir(dir).unwrap() {
        let path = entry.unwrap().path();
        if path.is_dir() {
            collect_files(base, &path, out);
        } else {
            out.push(path.strip_prefix(base).unwrap().to_string_lossy().replace('\\', "/"));
        }
    }
}

/// A fixture's temporary copy, removed on drop, panics included. Links inside it are removed as links first, never
/// followed into the shared `node_modules`.
struct TempProject {
    root: PathBuf,
    links: Vec<PathBuf>,
}

impl TempProject {
    /// A copy of `fixture` without its `expected*/` folders and `links.json` (and any `node_modules` or `out`).
    fn copy_of(fixture: &Path, label: &str) -> TempProject {
        let root = rbxts_test_support::temp_dir().join(format!("rbxts-rs-fixture-{label}-{}", std::process::id()));
        // a copy left by a killed run of the same process id
        let _ = std::fs::remove_dir_all(&root);
        let project = TempProject { root, links: Vec::new() };
        std::fs::create_dir_all(&project.root).unwrap();
        for entry in std::fs::read_dir(fixture).unwrap() {
            let entry = entry.unwrap();
            let name = entry.file_name().to_string_lossy().into_owned();
            if name.starts_with("expected")
                || name == "links.json"
                || name == "plugins.json"
                || name == "node_modules"
                || name == "out"
            {
                continue;
            }
            if entry.file_type().unwrap().is_dir() {
                copy_dir(&entry.path(), &project.root.join(&name));
            } else {
                std::fs::copy(entry.path(), project.root.join(&name)).unwrap();
            }
        }
        project
    }

    /// Links `relative` (inside the copy) to `target`.
    fn link(&mut self, relative: &str, target: &Path) {
        let link = self.root.join(relative);
        std::fs::create_dir_all(link.parent().unwrap()).unwrap();
        link_dir(&link, target);
        self.links.push(link);
    }
}

impl Drop for TempProject {
    fn drop(&mut self) {
        // innermost links first; removing a junction or a directory symlink removes the link, not its target
        for link in self.links.iter().rev() {
            if std::fs::remove_dir(link).is_err() {
                let _ = std::fs::remove_file(link);
            }
        }
        let _ = std::fs::remove_dir_all(&self.root);
    }
}

/// The test plugins a fixture names in its `plugins.json` (a list of `rbxts_test_plugins` names), registered for its
/// builds: a fixture whose tsconfig lists a transform needs the plugin that claims it.
fn fixture_plugins(fixture: &Path) -> Vec<String> {
    std::fs::read_to_string(fixture.join("plugins.json"))
        .ok()
        .map(|text| serde_json::from_str(&text).unwrap_or_else(|e| panic!("{}/plugins.json: {e}", fixture.display())))
        .unwrap_or_default()
}

/// Builds the project at `root` (no writes, unless `write`) with the test plugins `plugins`, on a thread with the
/// compiler's stack size.
fn build(root: &Path, write: bool, plugins: &[String]) -> CompileReport {
    let cwd = root.to_string_lossy().into_owned();
    let plugins: Vec<String> = plugins.to_vec();
    std::thread::Builder::new()
        .stack_size(STACK_SIZE)
        .spawn(move || {
            let plugins: Vec<Box<dyn DynPlugin>> = plugins
                .iter()
                .map(|name| rbxts_test_plugins::by_name(name).unwrap_or_else(|| panic!("no test plugin {name}")))
                .collect();
            let plugin_options = PluginOptions { plugins: &plugins, ..PluginOptions::default() };
            compile_project_with(
                &CompileOptions {
                    tsconfig: "tsconfig.json".into(),
                    cwd,
                    project_options: ProjectOptionLayer::default(),
                    out_dir_override: None,
                    write_partial: false,
                    no_write: !write,
                    checkers: None,
                },
                &plugin_options,
            )
        })
        .unwrap()
        .join()
        .unwrap()
}

/// Everything the build reported, one line each: fatal errors, warnings, diagnostics, internal errors and
/// unsupported kinds.
fn reported(report: &CompileReport, root: &Path) -> Vec<String> {
    let relative = |file: &str| {
        Path::new(file).strip_prefix(root).map_or_else(|_| file.to_owned(), |p| p.to_string_lossy().replace('\\', "/"))
    };
    let mut lines: Vec<String> = report.fatal.iter().map(|m| format!("fatal: {m}")).collect();
    lines.extend(report.warnings.iter().map(|w| format!("warning: {w}")));
    let all_diagnostics = report.diagnostics.iter().chain(report.files.iter().flat_map(|f| f.diagnostics.iter()));
    for d in all_diagnostics {
        let category = match d.category() {
            Category::Error => "error",
            Category::Warning => "warning",
            Category::Suggestion => "suggestion",
            Category::Message => "message",
        };
        let file = d.file().map(|f| relative(f.file_name())).unwrap_or_default();
        lines.push(format!("{category} {file}: {}", flatten_diagnostic_message(*d, " ")));
    }
    for file in &report.files {
        let name = relative(&file.file_name);
        lines.extend(file.internal_errors.iter().map(|e| format!("internal error {name}: {e}")));
    }
    lines
}

/// [`reported`], without the warnings that `warnings.txt` next to `expected` lists (the first line of each), and with
/// those of them that the build didn't give.
fn reported_but_warnings_of(expected: &Path, report: &CompileReport, root: &Path) -> Vec<String> {
    let mut lines = reported(report, root);
    for warning in std::fs::read_to_string(expected.with_file_name("warnings.txt")).unwrap_or_default().lines() {
        match lines.iter().position(|line| line.lines().next() == Some(warning)) {
            Some(i) => drop(lines.remove(i)),
            None => lines.push(format!("missing: {warning}")),
        }
    }
    lines
}

/// The build of `root` against `expected`: every failure, one entry each.
fn compare(report: &CompileReport, root: &Path, expected: &Path) -> Vec<String> {
    let mut failures = reported_but_warnings_of(expected, report, root);
    let mut produced = Vec::new();
    for file in &report.files {
        let relative = Path::new(&file.out_path)
            .strip_prefix(&report.out_dir)
            .unwrap_or(Path::new(&file.out_path))
            .to_string_lossy()
            .replace('\\', "/");
        produced.push(relative.clone());
        let Some(luau) = &file.luau else {
            failures.push(format!("{relative}: no output"));
            continue;
        };
        let expected_path = expected.join(&relative);
        let expected = std::fs::read_to_string(&expected_path);
        if expected.as_ref().ok() != Some(luau) && update_expected(&expected_path, luau.as_bytes()) {
            continue;
        }
        let Ok(expected) = expected else {
            failures.push(format!("{relative}: produced but not in expected/\n--- ours\n{luau}"));
            continue;
        };
        // exact, line ends included: the renderer writes `\n` as roblox-ts does, and `.gitattributes` checks every
        // `expected/` file out with LF whatever `core.autocrlf` says, so nothing needs normalising
        if *luau != expected {
            let line = luau
                .lines()
                .zip(expected.lines())
                .position(|(a, b)| a != b)
                .map_or_else(|| luau.lines().count().min(expected.lines().count()) + 1, |i| i + 1);
            failures.push(format!("{relative}: differs from expected at line {line}\n--- ours\n{luau}"));
        }
    }
    let mut expected_files = Vec::new();
    collect_files(expected, expected, &mut expected_files);
    for relative in expected_files {
        if !produced.contains(&relative) {
            failures.push(format!("{relative}: expected but not produced"));
        }
    }
    failures
}

/// Build infos, which the trees leave out: stock's `.rbxtsc.tsbuildinfo` and rbxts-rs's incremental state differ by
/// design.
fn is_build_info(path: &str) -> bool {
    path.ends_with(".tsbuildinfo") || path.ends_with(".rbxts-rs.tsbuildinfo")
}

/// The build's report, then its written output trees against `expected` (both ways), byte for byte: an asset is
/// copied as it is (line ends included), as stock does. `roots`: the output directories compared, relative to the
/// project; `expected/` is the tree of the only root `out`, else holds one tree per root at the same relative path.
/// Build infos are left out.
fn compare_tree(report: &CompileReport, root: &Path, expected: &Path, roots: &[&str]) -> Vec<String> {
    let mut failures = reported_but_warnings_of(expected, report, root);
    for &out_root in roots {
        let expected = if roots == ["out"] { expected.to_owned() } else { expected.join(out_root) };
        let prefix = if roots == ["out"] { String::new() } else { format!("{out_root}/") };
        failures.extend(compare_one_tree(&root.join(out_root), &expected, &prefix));
    }
    failures
}

/// One output tree against its expected tree; failures name files with `prefix`.
fn compare_one_tree(out: &Path, expected: &Path, prefix: &str) -> Vec<String> {
    let mut failures = Vec::new();
    let mut written = Vec::new();
    if out.is_dir() {
        collect_files(out, out, &mut written);
    }
    written.retain(|path| !is_build_info(path));
    let mut expected_files = Vec::new();
    if expected.is_dir() {
        collect_files(expected, expected, &mut expected_files);
    }
    for relative in &written {
        let ours = std::fs::read(out.join(relative)).unwrap_or_default();
        let shown = String::from_utf8_lossy(&ours).replace('\r', "\\r");
        let expected_path = expected.join(relative);
        match std::fs::read(&expected_path) {
            Ok(theirs) if theirs == ours => {}
            _ if update_expected(&expected_path, &ours) => {}
            Err(_) => failures.push(format!("{prefix}{relative}: written but not in expected/\n--- ours\n{shown}")),
            Ok(_) => {
                failures.push(format!("{prefix}{relative}: differs from expected (byte for byte)\n--- ours\n{shown}"))
            }
        }
    }
    for relative in expected_files {
        if !written.contains(&relative) {
            failures.push(format!("{prefix}{relative}: expected but not written"));
        }
    }
    failures
}

/// Builds a fixture copy, in each layout of its `links.json` (one default layout without one), and checks it.
///
/// `links.json` is `{ "project"?: dir, "layouts": { name: [[link, target], …] } }`: the project directory inside the
/// copy (default: the copy itself), and per layout the links to make, in order, each a path inside the copy and a
/// target: `@shared/<package>` for the shared `node_modules`'s `@rbxts/<package>`, `@node_modules` for the shared
/// `node_modules` itself and `@node_modules/<path>` for a path inside it, or a path inside the copy. Without
/// `links.json`, `node_modules` links to the shared `node_modules`.
fn check(area: &'static str) {
    check_in(area, None);
}

/// [`check`], comparing the written output tree instead: every file under the project's `out` (Luau and assets) equals
/// its `expected/` file byte for byte, and every `expected/` file is written.
fn check_tree(area: &'static str) {
    check_in(area, Some(&["out"]));
}

/// [`check_tree`] over several output directories (a build with project references): `expected/<root>` per root.
fn check_trees(area: &'static str, roots: &'static [&'static str]) {
    check_in(area, Some(roots));
}

/// [`check`] (`trees` None) or [`check_trees`].
fn check_in(area: &'static str, trees: Option<&'static [&'static str]>) {
    let node_modules = match node_modules() {
        Ok(path) => path,
        Err(why) => return skip(area, &why),
    };
    let fixture = Path::new(env!("CARGO_MANIFEST_DIR")).join("tests/fixtures").join(area);
    let links: Option<serde_json::Value> = std::fs::read_to_string(fixture.join("links.json"))
        .ok()
        .map(|text| serde_json::from_str(&text).unwrap_or_else(|e| panic!("{area}/links.json: {e}")));
    let project_dir = links.as_ref().and_then(|l| l["project"].as_str()).unwrap_or(".").to_owned();
    let layouts: Vec<(String, Vec<(String, String)>)> = match &links {
        None => vec![(String::new(), vec![("node_modules".to_owned(), node_modules.to_string_lossy().into_owned())])],
        Some(links) => links["layouts"]
            .as_object()
            .unwrap_or_else(|| panic!("{area}/links.json: no layouts"))
            .iter()
            .map(|(name, pairs)| {
                let pairs = pairs.as_array().unwrap_or_else(|| panic!("{area}/links.json: {name} is not a list"));
                let pairs = pairs
                    .iter()
                    .map(|pair| match pair.as_array().map(Vec::as_slice) {
                        Some([link, target]) => {
                            (link.as_str().unwrap().to_owned(), target.as_str().unwrap().to_owned())
                        }
                        _ => panic!("{area}/links.json: {name}: a link is [link, target]"),
                    })
                    .collect();
                (name.clone(), pairs)
            })
            .collect(),
    };

    let mut failures = Vec::new();
    for (layout, pairs) in layouts {
        let label = if layout.is_empty() { area.to_owned() } else { format!("{area}-{layout}") };
        let mut project = TempProject::copy_of(&fixture, &label);
        for (link, target) in pairs {
            let inside_shared = match target.strip_prefix("@node_modules") {
                Some("") => Some(""),
                Some(rest) => rest.strip_prefix('/'),
                None => None,
            };
            let target = match (target.strip_prefix("@shared/"), inside_shared) {
                (Some(package), _) => node_modules.join("@rbxts").join(package),
                (None, Some("")) => node_modules.clone(),
                (None, Some(inside)) => node_modules.join(inside),
                (None, None) if Path::new(&target).is_absolute() => PathBuf::from(target),
                (None, None) => project.root.join(target),
            };
            project.link(&link, &target);
        }
        let root = project.root.join(&project_dir);
        let report = build(&root, trees.is_some(), &fixture_plugins(&fixture));
        let layout_failures = if let Some(roots) = trees {
            compare_tree(&report, &root, &fixture.join("expected"), roots)
        } else {
            compare(&report, &root, &fixture.join("expected"))
        };
        if !layout_failures.is_empty() {
            failures.push(format!("{label}:\n{}", layout_failures.join("\n")));
        }
    }
    assert!(failures.is_empty(), "{}", failures.join("\n"));
}

#[test]
fn junction() {
    check("junction");
}

#[test]
fn preserved_links_workspace() {
    check("preserved_links_workspace");
}

#[test]
fn hoisted_workspace() {
    check("hoisted_workspace");
}

#[test]
fn junction_relative_dependency() {
    check("junction_relative_dependency");
}

#[test]
fn junction_two_links() {
    check("junction_two_links");
}

#[test]
fn junction_workspace() {
    check("junction_workspace");
}

#[test]
fn junction_roblox_types() {
    check("junction_roblox_types");
}

#[test]
fn binding() {
    check("binding");
}

#[test]
fn classes() {
    check("classes");
}

#[test]
fn contextual_this() {
    check("contextual_this");
}

#[test]
fn exprs() {
    check("exprs");
}

#[test]
fn json() {
    check_tree("json");
}

/// Export tables in TypeScript 5's order: exported functions first, then the rest in source order, then what
/// `export *` brings; namespaces likewise.
#[test]
fn export_order() {
    check("export_order");
}

/// The receiver of a function expression passed to an overloaded call: TypeScript 5 types its implicit `this` from
/// the first overload it checks it against in full (the first whose other arguments fit), even when that overload is
/// then rejected (stock output).
#[test]
fn overload_this() {
    check("overload_this");
}

/// A `baseUrl` project moved to TypeScript 7's `paths` (`"*"` for the names `baseUrl` resolved): the same output as
/// stock's with `baseUrl`, declarations' import types included.
#[test]
fn base_url_as_paths() {
    check_tree("base_url_as_paths");
}

/// `rootDirs` with `rootDir` (`src`), which TypeScript 7 needs where stock took the common source directory: the
/// outputs (Luau, declarations, a copied asset) laid out as stock's without it.
#[test]
fn root_dirs() {
    check_tree("root_dirs");
}

#[test]
fn declarations() {
    check_tree("declarations");
}

#[test]
fn write_transformed() {
    check_tree("write_transformed");
}

#[test]
fn project_references() {
    check_trees("project_references", &["out", "projects/common/out", "projects/shared/out"]);
}

#[test]
fn jsx() {
    check("jsx");
}

#[test]
fn literals() {
    check("literals");
}

#[test]
fn loops() {
    check("loops");
}

#[test]
fn luau_o2() {
    check("luau_o2");
}

#[test]
fn macros() {
    check("macros");
}

#[test]
fn stmts() {
    check("stmts");
}

/// An entity past U+10FFFF, which crashes stock roblox-ts: one error per entity, and the file is not written.
#[test]
fn stockfix_jsx_entity() {
    let node_modules = match node_modules() {
        Ok(path) => path,
        Err(why) => return skip("stockfix_jsx_entity", &why),
    };
    let fixture = Path::new(env!("CARGO_MANIFEST_DIR")).join("tests/error_fixtures/jsx_entity");
    let mut project = TempProject::copy_of(&fixture, "stockfix_jsx_entity");
    project.link("node_modules", &node_modules);
    let report = build(&project.root, false, &[]);
    let message =
        "JSX character entity is not a valid code point (above U+10FFFF)!\nSuggestion: Write the character itself.";
    assert_eq!(
        reported(&report, &project.root),
        vec![format!("error src/shared/entity.tsx: {message}"), format!("error src/shared/entity.tsx: {message}")]
    );
    let entity = report.files.iter().find(|f| f.file_name.ends_with("entity.tsx")).expect("entity.tsx is reported");
    assert!(!entity.is_clean() && !entity.written);
}

/// The errors that a build reports for `src/shared/<file>` of an error fixture, which writes no file: line, the text it
/// is about, first and last line of the message, in the order of the lines. `None` without a `node_modules`.
fn reported_errors(fixture: &str, file: &str) -> Option<Vec<String>> {
    let node_modules = match node_modules() {
        Ok(path) => path,
        Err(why) => {
            skip(fixture, &why);
            return None;
        }
    };
    let folder = Path::new(env!("CARGO_MANIFEST_DIR")).join("tests/error_fixtures").join(fixture);
    let mut project = TempProject::copy_of(&folder, fixture);
    project.link("node_modules", &node_modules);
    let report = build(&project.root, false, &[]);
    let source = std::fs::read_to_string(folder.join("src/shared").join(file)).unwrap();
    let file = report.files.iter().find(|f| f.file_name.ends_with(file)).expect("the file is reported");
    assert!(file.internal_errors.is_empty() && !file.written, "{:?}", file.internal_errors);
    let mut found = Vec::new();
    for d in &file.diagnostics {
        let (pos, end) = (d.pos().unwrap() as usize, d.end().unwrap() as usize);
        let line = source[..pos].matches('\n').count() + 1;
        let message = flatten_diagnostic_message(*d, "\n");
        let (first, last) = (message.lines().next().unwrap(), message.lines().last().unwrap());
        found.push(format!("{line} {}: {first} {last}", source[pos..end].lines().next().unwrap()));
    }
    found.sort_by_key(|line| line.split(' ').next().unwrap().parse::<u32>().unwrap());
    Some(found)
}

/// Each error and warning of `tests/error_fixtures/unsupported` is where a comment `^ text` points and says so, and
/// there are no others.
#[test]
fn unsupported() {
    let node_modules = match node_modules() {
        Ok(path) => path,
        Err(why) => return skip("unsupported", &why),
    };
    let fixture = Path::new(env!("CARGO_MANIFEST_DIR")).join("tests/error_fixtures/unsupported");
    let mut project = TempProject::copy_of(&fixture, "unsupported");
    project.link("node_modules", &node_modules);
    let report = build(&project.root, false, &[]);
    let mut failures = Vec::new();
    for file in &report.files {
        let name = Path::new(&file.file_name).file_name().unwrap();
        assert!(file.internal_errors.is_empty() && !file.written, "{:?}", file.internal_errors);
        let source = std::fs::read_to_string(fixture.join("src/shared").join(name)).unwrap();
        let mut expected = Vec::new();
        let mut code_line = 0;
        for (i, line) in source.lines().enumerate() {
            match line.trim_start().strip_prefix("//").map(str::trim_start).and_then(|c| c.strip_prefix("^ ")) {
                Some(text) => expected.push((code_line, line.chars().take_while(|&c| c != '^').count(), text)),
                None => code_line = i,
            }
        }
        for d in &file.diagnostics {
            let before = &source[..d.pos().unwrap() as usize];
            let line = before.matches('\n').count();
            let column = before[before.rfind('\n').map_or(0, |i| i + 1)..].chars().count();
            let message = flatten_diagnostic_message(*d, "\n");
            match expected.iter().position(|&(l, c, text)| l == line && c == column && message.contains(text)) {
                Some(i) => drop(expected.remove(i)),
                None => failures.push(format!("not expected: {name:?}:{}:{} {message}", line + 1, column + 1)),
            }
        }
        failures.extend(expected.iter().map(|(l, c, text)| format!("missing: {name:?}:{}:{} {text}", l + 1, c + 1)));
    }
    assert!(failures.is_empty(), "{}", failures.join("\n"));
}

/// A file that Luau can't load is an error at the statement, which names the function. roblox-ts builds it.
#[test]
fn luau_limits() {
    let node_modules = match node_modules() {
        Ok(path) => path,
        Err(why) => return skip("luau_limits", &why),
    };
    let fixture = Path::new(env!("CARGO_MANIFEST_DIR")).join("tests/error_fixtures/unsupported");
    let mut project = TempProject::copy_of(&fixture, "luau_limits");
    project.link("node_modules", &node_modules);
    let folder = project.root.join("src/shared");
    std::fs::remove_dir_all(&folder).unwrap();
    std::fs::create_dir_all(&folder).unwrap();
    let class = |body: &str| format!("print(1);\nexport class Shop {{\n\topen(list: number[]) {{\n{body}\t}}\n}}\n");
    let lines = |count: usize, line: &str| {
        (0..count).map(|i| format!("\t\t{}\n", line.replace('$', &i.to_string()))).collect::<String>()
    };
    // what these leave behind in the function goes into blocks, but not the variables of the program
    let get = "declare function get(i: number): { a?: { b?: { c?: number } } } | undefined;\n";
    let chains =
        lines(120, "if (get($)?.a?.b?.c) print($);") + &lines(90, "const v$ = get($)?.a?.b?.c ?? list.size();");
    let filters = lines(120, "print(list.filter((x) => x > $));") + &lines(90, "const l$ = list.map((x) => x + $);");
    std::fs::write(folder.join("fits.ts"), get.to_owned() + &class(&chains)).unwrap();
    std::fs::write(folder.join("fitsToo.ts"), class(&filters)).unwrap();
    // the file's own statements
    std::fs::write(folder.join("fitsAsWell.ts"), format!("{get}{}export {{}};\n", chains.replace("list.size()", "1")))
        .unwrap();
    std::fs::write(folder.join("large.ts"), class(&lines(210, "const v$ = list.size();"))).unwrap();
    let report = build(&project.root, false, &[]);
    for file in &report.files {
        let messages: Vec<_> = file.diagnostics.iter().map(|d| flatten_diagnostic_message(*d, "\n")).collect();
        if !file.file_name.ends_with("large.ts") {
            assert!(messages.is_empty(), "{messages:?}");
            continue;
        }
        let [message] = &messages[..] else { panic!("one error, not {messages:?}") };
        assert_eq!(file.diagnostics[0].pos(), Some("print(1);\n".len() as u32));
        for part in ["Out of local registers", "exceeded limit 200", "in `function Shop:open(list)`", "Split this"] {
            assert!(message.contains(part), "{message}");
        }
    }
    assert_eq!(report.files.len(), 4);
}

/// What `stockfix/src/shared/luauTuples.ts` may do with Luau code is a mistake with a TypeScript function. A misplaced
/// `$tuple` is one error, where rbxts-rs 0.3.1 had a second one about generics.
#[test]
fn stockfix_tuple_mistakes() {
    let Some(found) = reported_errors("tuple_mistakes", "tuples.ts") else { return };
    let found: Vec<&str> = found.iter().map(|error| error.split(" Suggestion: ").next().unwrap()).collect();
    let generic = "This generic expects one value, but LuaTuple represents multiple returns.";
    let mixed = "A function cannot return both a LuaTuple and a single value.";
    let macro_place = "$tuple() macro is only valid as an expression of a return statement!";
    assert_eq!(
        found,
        [
            format!("11 get(1, 2): {generic}"),
            format!("14 function first<V, K>(callback: (value: number) => LuaTuple<[V, K]> | V) {{: {mixed}"),
            format!("15 callback(1): {mixed}"),
            "17 (value) => $tuple(value, value): These signatures disagree on how a LuaTuple is passed or returned."
                .to_owned(),
            format!("17 first((value) => $tuple(value, value)): {mixed}"),
            format!("20 either(): {mixed}"),
            format!("24 $tuple(1, 2): {macro_place}"),
            format!("27 $tuple(1, 2): {macro_place}"),
            format!("27 $tuple(3, 4): {macro_place}"),
        ]
    );
}

/// Reading, writing, deleting and destructuring what may be an array (from 1) or another object (keys as they are).
#[test]
fn stockfix_mixed_array_index() {
    let Some(found) = reported_errors("mixed_array_index", "indexes.ts") else { return };
    let found: Vec<&str> = found.iter().map(|error| error.split(" Suggestion: ").next().unwrap()).collect();
    let error = "Cannot index a value that is either an array or another object!";
    assert_eq!(
        found,
        ["4 value[1]", "5 value[1]", "6 value[2]", "7 0", "8 (value as typeof value | undefined)?.[0]"]
            .map(|e| format!("{e}: {error}"))
    );
}

/// The JSX ordering's pure datatype constructors (`stockfix/src/shared/jsxConstructors.tsx`) recognised through the
/// linked `@rbxts/types` with `preserveSymlinks` too, where the program names its files by the link path instead of
/// the real one: the output is the same (`expected/shared/jsxConstructors.luau`).
#[test]
fn stockfix_jsx_constructors_with_preserve_symlinks() {
    let node_modules = match node_modules() {
        Ok(path) => path,
        Err(why) => return skip("stockfix_jsx_constructors_with_preserve_symlinks", &why),
    };
    let fixture = Path::new(env!("CARGO_MANIFEST_DIR")).join("tests/fixtures/stockfix");
    let mut project = TempProject::copy_of(&fixture, "stockfix_jsx_preserve");
    project.link("node_modules", &node_modules);
    let tsconfig = project.root.join("tsconfig.json");
    let text = std::fs::read_to_string(&tsconfig).unwrap();
    let with = text.replacen("\"compilerOptions\": {", "\"compilerOptions\": {\n\t\t\"preserveSymlinks\": true,", 1);
    assert_ne!(with, text, "the fixture's tsconfig has compilerOptions");
    std::fs::write(&tsconfig, with).unwrap();
    let report = build(&project.root, false, &[]);
    let file = report.files.iter().find(|f| f.file_name.ends_with("jsxConstructors.tsx")).expect("jsxConstructors.tsx");
    let expected = std::fs::read_to_string(fixture.join("expected/shared/jsxConstructors.luau")).unwrap();
    assert_eq!(file.luau.as_deref(), Some(expected.as_str()));
}

/// The outputs, then `runtime/check.luau` on them with Lune (`lune` on the PATH; skipped and said so without it).
#[test]
fn stockfix() {
    check("stockfix");
    let fixture = Path::new(env!("CARGO_MANIFEST_DIR")).join("tests/fixtures/stockfix");
    match std::process::Command::new("lune").args(["run", "runtime/check.luau"]).current_dir(&fixture).output() {
        Err(e) => {
            let _ = writeln!(std::io::stderr(), "fixtures::stockfix: the Lune runtime check skipped: lune: {e}");
        }
        Ok(output) => assert!(
            output.status.success() && String::from_utf8_lossy(&output.stdout).starts_with("ok "),
            "runtime/check.luau:\n{}{}",
            String::from_utf8_lossy(&output.stdout),
            String::from_utf8_lossy(&output.stderr)
        ),
    }
}

/// The files are transformed and reported in roblox-ts's order (`order.txt`, from stock roblox-ts), not program order.
#[test]
fn transform_order() {
    check("transform_order");
    let Ok(node_modules) = node_modules() else { return };
    let fixture = Path::new(env!("CARGO_MANIFEST_DIR")).join("tests/fixtures/transform_order");
    let mut project = TempProject::copy_of(&fixture, "transform_order-files");
    project.link("node_modules", &node_modules);
    let report = build(&project.root, false, &[]);
    let root = format!("{}/", project.root.to_string_lossy().replace('\\', "/"));
    let ours: Vec<String> = report
        .files
        .iter()
        .map(|f| {
            let name = f.file_name.replace('\\', "/");
            name.strip_prefix(&root).unwrap_or(&name).to_owned()
        })
        .collect();
    let expected = std::fs::read_to_string(fixture.join("order.txt")).unwrap();
    let expected: Vec<&str> = expected.lines().filter(|l| !l.is_empty()).collect();
    assert_eq!(ours, expected);
}

/// `write_transformed` without a TypeScript transformer (its tsconfig's `plugins` entry removed): stock roblox-ts
/// writes no `.transformed.ts` then, and its clean removes old ones; the Luau is the same.
#[test]
fn write_transformed_without_transformers() {
    let Ok(node_modules) = node_modules() else { return };
    let fixture = Path::new(env!("CARGO_MANIFEST_DIR")).join("tests/fixtures/write_transformed");
    let mut project = TempProject::copy_of(&fixture, "write_transformed-none");
    project.link("node_modules", &node_modules);
    let tsconfig = project.root.join("tsconfig.json");
    let text = std::fs::read_to_string(&tsconfig).unwrap();
    let without = text.replace(",\n\t\t\"plugins\": [{ \"transform\": \"./identity.cjs\" }]", "");
    assert_ne!(text, without, "the fixture's tsconfig lists the transformer");
    std::fs::write(&tsconfig, without).unwrap();
    std::fs::create_dir_all(project.root.join("out")).unwrap();
    std::fs::write(project.root.join("out/stale.transformed.ts"), "export {};\n").unwrap();
    let report = build(&project.root, true, &[]);
    let mut failures = reported(&report, &project.root);
    let mut written = Vec::new();
    collect_files(&project.root.join("out"), &project.root.join("out"), &mut written);
    written.sort();
    let mut expected: Vec<String> = Vec::new();
    collect_files(&fixture.join("expected"), &fixture.join("expected"), &mut expected);
    expected.retain(|f| !f.contains(".transformed."));
    expected.sort();
    if written != expected {
        failures.push(format!("written {written:?}, expected {expected:?}"));
    }
    for file in &expected {
        if std::fs::read(project.root.join("out").join(file)).ok()
            != std::fs::read(fixture.join("expected").join(file)).ok()
        {
            failures.push(format!("{file}: differs from expected"));
        }
    }
    assert!(failures.is_empty(), "{}", failures.join("\n"));
}

/// A solution config in the middle of the graph: the root references `projects/group` (`files: []`, only
/// references), which references `left` and `right`, both referencing `common`. `expected/` is stock's `out`.
#[test]
fn midsolution() {
    check_tree("midsolution");
}

/// `midsolution` with an error: the solution config in the middle passes the failure on, as roblox-ts's `blocked`
/// does. An error in `common` blocks every other project (stock reports that error alone and writes no output); one
/// in `left` blocks the group and the root, while `common` and `right` build (`expected-error-left/`, stock's `out`
/// but for its runtime include copy, which rbxts-rs leaves to a successful build).
#[test]
fn midsolution_errors() {
    let Ok(node_modules) = node_modules() else { return };
    let fixture = Path::new(env!("CARGO_MANIFEST_DIR")).join("tests/fixtures/midsolution");
    let cases: [(&str, &str, &str, &str, &str); 2] = [
        (
            "common",
            "projects/common/src/util/math.ts",
            "export const twice",
            "export const bad: number = \"x\";\nexport const twice",
            "error projects/common/src/util/math.ts: Type 'string' is not assignable to type 'number'.",
        ),
        (
            "left",
            "projects/left/src/index.ts",
            "make(twice(1))",
            "make(\"1\")",
            "error projects/left/src/index.ts: Argument of type 'string' is not assignable to parameter of type 'number'.",
        ),
    ];
    let mut failures = Vec::new();
    for (case, file, find, replace, expected_error) in cases {
        let mut project = TempProject::copy_of(&fixture, &format!("midsolution-error-{case}"));
        project.link("node_modules", &node_modules);
        let path = project.root.join(file);
        let text = std::fs::read_to_string(&path).unwrap();
        assert!(text.contains(find), "{case}: {file} has no `{find}`");
        std::fs::write(&path, text.replacen(find, replace, 1)).unwrap();
        let report = build(&project.root, true, &[]);
        let lines = reported(&report, &project.root);
        if lines != [expected_error] {
            failures.push(format!("{case}: reported {lines:?}"));
        }
        let expected = fixture.join(format!("expected-error-{case}"));
        failures.extend(
            compare_one_tree(&project.root.join("out"), &expected, "out/").into_iter().map(|f| format!("{case}: {f}")),
        );
        if project.root.join("include").exists() {
            failures.push(format!("{case}: a failing build copied the runtime include"));
        }
    }
    assert!(failures.is_empty(), "{}", failures.join("\n"));
}
