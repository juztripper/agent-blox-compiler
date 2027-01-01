# How the compiler works

For people who work on the compiler: where everything is, and how a build goes. [`design.md`](design.md) has the reasons.

## Where everything is

| | |
| --- | --- |
| `crates/rbxts_cli` | the `rbxtsc` command and watch mode, as a library (`Cli`) and a program |
| `crates/rbxts_project` | loads the tsconfig and the program, reads the Rojo project, translates paths |
| `crates/rbxts_transform` | TypeScript to Luau, in files named after roblox-ts's `TSTransformer`; also builds, rebuilds and the compiler's side of plugins |
| `crates/rbxts_luau` | the Luau syntax tree and what writes it as text |
| `crates/rbxts_plugin` | the interface for plugins |
| `crates/rbxts_luau_check` | Luau's own compiler: it reads every file we write, and names what doesn't load |
| `crates/rbxts_bench` | `rbxts-bench`, which measures and compares builds |
| `crates/rbxts_probe` | tests of the tsrs behaviour that we rely on |
| `crates/rbxts_test_*` | plugins and helpers for tests |
| `templates/compiler` | a compiler with a project's own plugins, to copy ([how](../templates/compiler/README.md)) |
| `tools` | scripts that run roblox-ts's tests, compare with it, record what it answers, collect licenses, and find dead links |
| `npm` | the packages of a release |

## A build

`BuildSession` in `rbxts_transform::build` runs every build. `rbxtsc` is a session with one build, and `rbxtsc -w` one
that builds again after each change.

1. **Load.** tsrs parses the program and resolves its modules. The Rojo project, the package paths and the options are
   read beside it.
2. **Check.** TypeScript's errors, and ours about the project.
3. **Transform and write as text.** Each file on its own, on several threads. Plugins take part here.
4. **Commit.** Every output goes into a temporary file first, and then all are renamed into place. If one fails, the
   old ones come back. Then outputs without a source are deleted.

A build with an error writes nothing.

### Errors

Every error of a build is reported at once: TypeScript's, and roblox-ts's and the plugins' of each file that TypeScript
found nothing wrong with. What only follows from another error is left out: a file with a type error is not
transformed, an error about a value whose type TypeScript could not find out is not reported beside that one
(`DiagnosticService::follow_ups`), and errors in the tsconfig or missing compiler types are reported alone.

### Packages behind a link

pnpm, Bun and workspaces link packages. roblox-ts recognises Roblox's types by the path of their files, which fails
through a link and changes the output without a word. This compiler compares the real path too (`is_in_rbxts_types` in
`util/types.rs`). Windows can't follow a relative link inside of a junction, so `rbxts_project::links` does.

### JSON and declarations

A JSON file is copied, and Rojo turns it into a module. An import of it names that copy. With `declaration`, tsrs writes
the `.d.ts` files, and two of roblox-ts's rewrites are applied to them as text (`project/emit_declarations.rs`).

### Project references

`rbxts_project::graph` reads and checks the graph, and `build::references` gives each project a session of its own. A
project is built after the ones that it references. It is blocked if one of those failed, and skipped if nothing that it
reads has changed. `--out-dir` builds only the root project.

## Building again

What a rebuild transforms:

- every file, if the compiler, an option, a tsconfig, the Rojo project or a plugin's input changed, or which private
  methods some file reads by name (`grid["keyOf"]`): these can't be functions (`util/private_functions.rs`);
- otherwise the files that changed and every file that imports them, directly or not, as roblox-ts does;
- files whose output is gone or was edited by hand;
- files in which a plugin read something that now answers differently.

For the others, their warnings and what plugins stored about them are kept. An `incremental` project keeps this in
`<name>.rbxts-rs.tsbuildinfo`, for the next time that `rbxtsc` starts.

### Watch mode

The watcher knows every path that the last build read, also the ones that didn't exist, such as a package that isn't
installed yet. Files that it wrote itself start nothing, and neither do files that are still as the build read them.
Changes within 100 ms are one rebuild.

A rebuild keeps the program if everything it was loaded from is the same, and parses only the changed files. The memory
of the old program is freed. If the process still grows past `RBXTS_WATCH_MEMORY_LIMIT_MB` (2048, 0 for no limit), it
starts again on its own.

`--timings` prints how long each step took, `--json` prints builds and errors for other programs to read ([`json.md`](json.md)), and
`RBXTS_WATCH_DEBUG=1` prints every event and what was made of it.

## Plugins

`rbxts_plugin` describes them, and [`design.md`](design.md) how they fit in. A compiler with plugins is a program of its
own:

```rust
fn main() -> std::process::ExitCode {
    rbxts_cli::Cli::new().plugin(my_plugin::MyPlugin::new()).run()
}
```

A plugin takes the entries of `plugins` in the tsconfig that it knows. An entry that no plugin takes gets roblox-ts's
warning if its package isn't installed, and an error if it is, because transformers don't run here.

## Tests

`just setup` once, then `just test`.

- **Fixtures** (`crates/rbxts_transform/tests/fixtures`): small projects with the Luau that they should give, first
  written by roblox-ts. `RBXTS_RS_FIXTURE_UPDATE=1` writes it again. A `links.json` builds one with linked packages.
- **The runtime library** (`crates/rbxts_transform/tests/runtime`): specs in Luau that Lune runs on `include/`, among
  them roblox-lua-promise's own. `lune run tests/runtime/check.luau` runs them alone. The `stockfix` fixture runs
  compiled code with the same library.
- **Rebuilds** (`tests/watch_fixtures`): scripts of edits. After every step, the output has to equal that of a clean
  build.
- **roblox-ts's own tests** (`just test-roblox-ts`): built with rbxtsc and run in Lune, and its list of code that has to
  be refused.
- **Answers of the original packages**: the scripts `tools/gen-*.cjs` and `tools/dump-*.cjs` record what Node,
  roblox-ts's Rojo reader, its setup and its Luau writer answer, and tests compare ours.

Without `just setup`, tests that need the packages are skipped. In CI, or with `RBXTS_RS_FIXTURE_REQUIRE=1`, they fail.

`rbxts-bench` compares on projects of your own: `build --parity <folder>` with a build of roblox-ts, and
`watch-parity` rebuilds with clean builds. [`bench/README.md`](../bench/README.md) is about speed.
