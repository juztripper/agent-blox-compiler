# tsrs, the type checker underneath, and how to update it

For people who work on the compiler. If you only use it, [the differences that TypeScript 7 makes](differences.md#typescript-7) are all you need.

This compiler links tsrs, the Rust port of TypeScript 7, directly as Rust crates in the same process. There is no wrapper,
no IPC and no patched tsrs code. Everything roblox-ts-specific lives in this compiler.

## It follows TypeScript 7.1

Stock roblox-ts runs on TypeScript 5. This compiler reads and checks a project as TypeScript 7.1 does: its tsconfig rules,
module resolution and diagnostics are TypeScript 7.1's, by design. TypeScript 5
behaviour is reproduced only where the emitted Luau or the plugin API needs it: where Luau would run otherwise, where
it must agree with Luau stock roblox-ts compiled (npm packages ship such Luau), or where a plugin relies on it.
Projects move their tsconfig to TypeScript 7.1 (`upgrading.md`), and
TypeScript transformers are rewritten as plugins anyway, so neither is a reason to keep TypeScript 5
behaviour.

### The tsconfig: TypeScript 7.1's rules, not emulated

Early versions of rbxts-rs emulated three TypeScript 5 tsconfig behaviours. They are gone; TypeScript 7.1's own errors stand.
- **No `types`.** TypeScript 5 put every package of the type roots into the program when the tsconfig has no
  `types`; TypeScript 7 puts none, so `@rbxts/compiler-types` and `@rbxts/types` are missing. rbxtsc then says which
  tsconfig leaves them out, and the line to add (`Project::missing_types`).

  The entries are named relative to `typeRoots`, as roblox-ts's check of `types` wants them. `"types": ["*"]` is
  TypeScript 7's way to TypeScript 5's rule (every type-root package); roblox-ts's check lets `"*"` through.
- **`baseUrl`** is `TS5102: Option 'baseUrl' has been removed. Please remove it from your configuration.`, with
  TypeScript 7's hint `Use '"paths": {"*": ["./src/*"]}' instead.` An error of the options is reported alone.
- **`rootDirs` without `rootDir`.** With an output directory and no `rootDir`, TypeScript 7 lays the outputs out
  under the tsconfig's directory and refuses a project whose sources have another common directory: `TS5011: The
  common source directory of 'tsconfig.json' is './src'. The 'rootDir' setting must be explicitly set to this or
  another path to adjust your output's file layout.`
- **Removed options** (`moduleResolution: node` / `node10`: TS5108; `downlevelIteration`, `baseUrl` and others:
  TS5102) are TypeScript 7's errors too.

### TypeScript 5 behaviour kept, and why

| Layer | What it changes | Why it stays |
|---|---|---|
| `mark_ts5_context_sensitive_functions` (`rbxts_project`), read by `util/is_method.rs` | a function expression's or object literal method's contextual `this`: `function(self)` or `function()` in Luau, and the overload chosen | the Luau calling convention, which must match the Luau a callback slot expects (a stock-compiled package's included) |
| `build/transform_order.rs` | the order files are transformed and reported in (`FileIndex`) | plugin API (Flamework's ids and `flamework.build`); roblox-ts's own algorithm |
| Export order (`TransformState::get_module_exports`) | the order of export tables | tsrs's own symbol-table order, no code of ours; the insertion order can reach runtime through `pairs` |

### TypeScript 5 behaviour dropped

Each only reproduced TypeScript 5's diagnostic cosmetics, an output with no effect, or (the last three) plugin
behaviour, which follows TypeScript 7.1 too; TypeScript 7.1's stands.
- TS2769's elaboration (`overload_errors.rs`): TypeScript 7 elaborates only the last overload (`The last overload gave
  the following error.`) and may put the error on the failing argument or the callee where TypeScript 5 put it on the
  call. The code is TS2769 in both.
- The span of TS7011, and of TS2683's related information, on an anonymous function expression: TypeScript 7 spans
  the name it is assigned to (`c1` in `const c1 = function () {}`), TypeScript 5 the function's first token.
- The related information of TS1007 ("The parser expected to find a '}' to match the '{' token here."): TypeScript
  7's span is empty (its layout underlines the character after it).
- rbxtsc's printed layout (`rbxts_cli/src/pretty.rs` was a port of TypeScript 5's
  `formatDiagnosticsWithColorAndContext`, as roblox-ts prints): rbxtsc prints TypeScript 7.1's, through tsrs's writer
  (docs/design.md, "Diagnostics"): related information on one line with its location, an empty span's next character
  underlined, an error summary, plain output when stdout is not a terminal, LF line ends on Windows too.
- A declaration map's empty `"sourceRoot":""`: TypeScript 7 leaves it out.
- A type's property order for plugins (`util/ts5_property_order.rs`, `Cx::ts5_properties_of_type`): plugins get
  TypeScript 7.1's, `Cx::properties_of_type` (below, "Property order for plugins"). Flamework lays its guards and
  serializer out in it, so their layouts follow TypeScript 7.1 too.
- The identifier set seam names avoid (`plugins/identifiers.rs`, TypeScript 5's `sourceFile.identifiers`: every
  identifier, JSDoc's included, and the literals its parser interned): it is TypeScript 7.1's, tsrs's
  `SourceFile::has_identifier` (every identifier and every string, numeric, big-integer and no-substitution template
  literal in the tree; no JSDoc). A plugin's local named after a JSDoc-only name keeps it now, and one named after a
  string literal's text anywhere in the file (`print("x")`) is numbered (`x_1`).
- Plugin duplicates by TypeScript 5.9's `compareDiagnostics` (`compile::drop_plugin_duplicates`): the build keeps one
  of each plugin diagnostic as TypeScript 7.1's `SortAndDeduplicateDiagnostics` does (tsrs's
  `sort_and_deduplicate_diagnostics`, which rbxtsc's reporter applies to the whole build): copies that differ in
  category are two diagnostics, the kept copy carries the related information of all the copies, and copies whose
  related information differs only by file sort by the file name as it is (TypeScript 5 lowercased it on Windows).

None of the dropped layers changes Luau without plugins.

## Where tsrs comes from

This compiler builds on the official tsrs, <https://github.com/oxc-project/tsrs>, as a git dependency on a release tag.

- A crate that names tsrs crates itself must use the same URL and `tag`. Cargo does not enforce this: another spelling
  of the same commit silently builds a second copy of tsrs, and the only error comes where tsrs types cross the
  boundary (E0308, `tsrs_checker::Checker` vs `rbxts_plugin::ts::Checker`). Prefer the `rbxts_plugin::ts` re-exports,
  and check that `cargo tree -d` lists no tsrs crate.
- A depending workspace inherits neither this compiler's `Cargo.lock` (start its lock from this one) nor its profiles: copy
  `[profile.dev]` (opt-level 3) and `[profile.dev.package.luau0-src]` (`debug-assertions = false`, or Luau's asserts
  break into the debugger), and `rust-toolchain.toml`.
- **Rule:** no patched tsrs. An item that is private is reached through a public one, or a small helper is copied into
  the compiler with a `// rbxts-rs:` comment:

| Private in tsrs | Reached through |
|---|---|
| the type getters and fields | their `*_exported` wrappers and getters |
| `Checker::error_type` | the type of `get_unknown_symbol()` (`util::types::get_error_type`) |
| `Checker::get_emit_resolver` | `new_emit_resolver`, once per checker (`MultiTransformState::emit_resolver`); its state is the checker's |
| `Checker::create_array_type` | the global `Array` type, for rest patterns (`get_assignment_pattern_type`) |
| the pool's checker count and each file's checker | `for_each_checker_parallel` and `for_each_checker_group` (`rbxts_project::CheckerOwners`) |

## Updating tsrs

Pin the version and update on purpose, never automatically. tsrs is pre-1.0, so a release can change its API.

1. **Move the tag.** Take the release GitHub marks as latest (`gh release list -R oxc-project/tsrs`), not the last line
   of a sorted tag list: `sort -V` puts `v7.1.0` before its own betas and release candidates. Set it as the `tag` of
   every tsrs entry in `Cargo.toml`.
   - If the new tsrs raises `rust-version` (its `Cargo.toml`), move to that toolchain (the `channel` of tsrs's
     `rust-toolchain.toml` names a patch level; a later patch of the same minor alone is no reason to
     move): `channel` in `rust-toolchain.toml`, `rust-version` in `Cargo.toml` and the install commands in
     `README.md`, `docs/installing.md` and `templates/compiler`. The exact version, never `stable`.
2. **Update `Cargo.lock`.** It started as a copy of tsrs's lock file, so the transitive versions match what tsrs tests
   with. Re-sync the shared dependencies with the new tsrs lock file: `cargo update -p <name>@<ours> --precise
   <tsrs's>` for each registry package both lock files have at different versions. Packages only this compiler uses keep
   their versions.
   Then compare the registry entries with the old lock, dependency lists included: `cargo update` also moves packages
   that nothing asked for, such as `windows-sys`. Put such lines back and check the lock with `cargo metadata
   --locked`.
   Write the licenses again with `just licenses`.
3. **Fix API breaks.** Build the workspace and fix every compile error: renamed or reshaped checker methods, AST
   accessors, flags and symbol lookups. This is mechanical, and the compiler finds all of it. An item upstream made
   private again is reached through a public equivalent (an `*_exported` wrapper, a getter), as above.
4. **Catch behaviour changes.** These are the subtle part, because they compile cleanly but change the output. Run
   `just ci` and `just test-roblox-ts`. Then build a few large projects with `main` and with the update, and compare
   their outputs (`rbxts-bench build --parity <folder of main's output> --report <file>`). An update should change
   nothing. For each file that differs, find the tsrs commit that caused it, then either adapt this compiler (with a
   `// rbxts-rs:` note) or report it upstream.
5. **Re-measure** `rbxts-bench load` and a full build (see `bench/README.md`), so a performance regression doesn't
   slip in.
6. **Check again before merging:** re-run parity on the result as it will merge.

## TypeScript 7 behaviour the port depends on

Re-check these after an update; they are where tsrs's behaviour reaches our output.
- `getTrueType()` without an argument is the *regular* true type (`regular_true_type`), not the fresh one. `??`
  lowering depends on it.
- `get_exports_of_module` keeps the symbol table's insertion order, which is TypeScript 5's: the binder binds a
  block's function declarations first (`bind_each_statement_functions_first`), and `export *` adds its names after the
  module's own. This compiler uses that order for export tables and namespaces (`TransformState::get_module_exports`);
  TypeScript 7's API sorts the exports with `compare_symbols_exported`, which is not used.
- An omitted binding element (`[, a]`) is a nameless `BindingElement`.
- `Node::text()` panics on a `QualifiedName`.
- Positions are UTF-8 byte offsets. `tsrs_ast::positionmap` converts them to UTF-16 where text positions reach the
  output.
- **Context-sensitive functions** (kept, above). TypeScript 5 takes every function expression and object literal method without
  type parameters and without a `this` parameter for context sensitive (its implicit `this` is contextually typed);
  TypeScript 7's `has_context_sensitive_parameters` takes only one that uses `this` (its `ContainsThis` flag).
  That decides whether such a function gets its contextual `this` (`function () {}` in a `(this: Foo) => void` slot
  is `function(self)` in stock's output), and in an overloaded call it decides which overload fixes that `this`
  (TypeScript 5 fixes it from the first overload it checks the function against in full, even one it then rejects),
  generic inference, and when no overload matches (TS2769). `rbxts_project` (`mark_ts5_context_sensitive_functions`)
  sets `ContainsThis` on those functions after binding, before anything is checked, so TypeScript 7's checker judges
  them as TypeScript 5's; watch marks each file it binds again. Nothing else reads the flag on a function node:
  re-check that (`ContainsThis` in `tsrs_checker` and `tsrs_ast`) after an update. TypeScript 7 also takes a
  generator whose `yield` is context sensitive for context sensitive (`has_context_sensitive_yield_expression`),
  which no flag decides: see "A context-sensitive `yield`" below.
- `implements` entries are TypeReference nodes. `getIndexTypeOfType` takes a key type. A property access through an
  index signature gives an `__index` symbol. There is no `__String`.
- **Threading:** the checker is not `Send`, and `get_type_checker` takes a non-reentrant guard. Checking needs a
  512 MiB stack. Set only `checkers`: `single_threaded` also makes parsing and binding serial.

### The fast preset
tsrs follows the TypeScript compiler's own settings unless its fast preset is on. This compiler turns it on
(`rbxts_project::use_tsrs_fast_preset`), because type checking takes about 20 % less time with it. It has to be set
before the first checker exists. `TSRS_FAST=0` turns it off, to compare with tsrs's reference settings.

- The output is the same with and without it.
- The files are assigned to checkers by a fixed rule, and this compiler transforms each file on the checker that has it.
- What tsrs's own command line adds, work stealing and freeing files that were checked, stays off: the transform reads
  the trees afterwards.
- **A limit on inference:** when a call's return type names none of its type parameters, tsrs gives up after 100,000
  steps and reports TS2589 ("Type instantiation is excessively deep and possibly infinite."), where TypeScript goes on.
  It takes two versions of a very large generic class to reach that. If a build reports a TS2589 that `tsc` does not,
  set `TSRS_DEAD_RETURN_INFERENCE=0`.

### Messages of our own
A message made with `tsrs_ast::new_ad_hoc_message` lives as long as the checker that was in use, and watch mode frees
checkers. This compiler keeps its messages across builds, so it makes them with
`rbxts_transform::shared::diagnostics::new_ad_hoc_message`.

### Unpaired surrogates
tsrs keeps half of a surrogate pair in a string's value in a form of its own, and this compiler writes that form where it
writes a value and not the source text: enum members and tagged templates. Luau has no use for either.

## TypeScript 5 behaviour that is not reproduced

Known, accepted differences from stock roblox-ts on TypeScript 5, each inherent to TypeScript 7. A few make a build
fail where stock's passes, and the entry says how to write it for both; one can change a diagnostic's text. The
last section lists Luau behaviour that stock's output, and so this compiler's, can meet.

- **Property order for plugins.** Plugins get a type's properties in TypeScript 7.1's order (`Cx::properties_of_type`,
  tsrs's `get_properties_of_type`), not TypeScript 5's. TypeScript 5 listed a class's or interface's inherited
  members in its bases' order, a symbol's late-bound members last, and a union's or a mapped type's over a union of
  keys (`Record`, `Pick`) by type ids. TypeScript 7.1 lists a class's or interface's own members as declared, then each
  base's in the order of its `extends` clause; sorts any other object type's members by declaration (the file in
  program order, then the position; members with no declaration, such as `Record<"b" | "a", V>`'s, last, by name);
  and lists a union's properties in the order of its constituent with the fewest and no index signature (the first by
  content, `compareTypes`, when several have as few). No type id decides it, so it is the same for any checker count
  and assignment and in clean, watch and incremental builds (`rbxts_transform/tests/property_order.rs`). Members
  declared in two files (a global interface declared in two, a mapped type over bases from two files) follow the
  program's file order, which an edit can change (a new import in an earlier file, a rename). typescript 7.1.2's
  `getPropertiesOfType` lists the same as rbxts-rs on every case of `rbxts_transform/tests/plugin_fixtures/props`.
  Flamework lays its guards and serializer out in this order: their layouts are
  TypeScript 7.1's, not TS5 Flamework's.

- **Projects on a network path.** Stock roblox-ts builds a project in a UNC folder (`\\server\share\…`). tsrs
  refuses network paths (UNC and `\\?\` / `\\.\` device roots) before any file access, as TypeScript 7.1 does
  (TypeScript ce30dd50a5, "Ban network paths wholesale": a network path can authenticate to an arbitrary host), so
  rbxtsc reports `TS5083: Cannot read file` for the tsconfig. Build from a local path or a mapped drive letter.
- **Grammar errors TypeScript 7 added.** TypeScript 7's checker reports some grammar errors TypeScript 5.9 does not,
  for example `error TS18064: Private identifiers cannot be used in destructuring patterns.` (`const { #x: v } = obj`).
  A file with one fails to build in this compiler, where stock roblox-ts reports its own diagnostic for the construct when
  it reaches the file (or nothing, when an earlier file's error stops it). Both refuse the code; only the message
  differs.
- **Diagnostic message text and spans.** Every diagnostic matches stock in its code, file, exit code and the rule
  that a failing build writes nothing. Its message text, related information and some spans follow TypeScript 7.1
  (above, "TypeScript 5 behaviour dropped": TS2769, TS7011/TS2683, TS1007). Other cases, accepted
  as they are:
  - **Printed type order.** Literal unions print in TypeScript 7's order (`"a" | "b" | "c"`, where TypeScript 5
    gives `"a" | "c" | "b"`), and so do the keys of a mapped or `Record` type and the properties of a JSX attributes
    type (`{ a: number; children: string; }`, where TypeScript 5 gives `{ children: string; a: number; }`).
  - **Index-signature related information.** TypeScript 7 adds "The expected type comes from this index signature."
    where TypeScript 5 prints none.
  - **JSX children of overloaded components.** When the last overload fails on a child, TypeScript 7 reports a
    TS2769 at each failing child with "The last overload gave the following error.", while TypeScript 5 reports one
    "Overload N of M" TS2769 at the element. For a child-count error (TS2745/TS2746), TypeScript 5 also prints the
    TS2745/TS2746 on its own, and its chain has no "Overload N of M" line.

  Code and exit stay the contract. The CLI fixtures that print a dropped layer's diagnostics keep stock's stdout as
  `stock-stdout.txt` beside rbxts-rs's `expected-stdout.txt`, and the test checks they have the same codes in the
  same files.
- **Declaration maps.** TypeScript 7 maps some declarations (constructors, a specifier `transformPaths` rewrites)
  differently from TypeScript 5: `.d.ts.map` files are not byte-equal to stock roblox-ts's. The `.d.ts` files are.
  The maps' other fields are TypeScript 5's, but for the empty `sourceRoot`, which TypeScript 7 leaves out.
- **A context-sensitive `yield`.** TypeScript 7 takes a generator function for context sensitive when a `yield` in it
  yields a context-sensitive expression (`has_context_sensitive_yield_expression`); TypeScript 5 looks only at
  parameters and returns. After `mark_ts5_context_sensitive_functions` (every function expression without a `this`
  parameter is context sensitive in both), this differs only for a generator function expression or method with an
  explicit `this` parameter, no unannotated parameter and such a `yield`, and only where it is an argument of a call
  whose overload choice or inference depends on when it is checked. TypeScript 7 checks it after the other arguments,
  TypeScript 5 with them: `g<T>(make: (this: void) => Generator<(x: T) => void>, value: T)` called as
  `g(function* (this: void) { yield (x) => { const n: number = x; }; }, "s")` infers `T` from `"s"` first in
  TypeScript 7 (`Type 'string' is not assignable to type 'number'.`) and fixes it to `unknown` in TypeScript 5 (`Type
  'unknown' is not assignable to type 'number'.`). No flag decides it (the check walks the yields), so it is not
  reproduced; the test `rbxts_cli/tests/fixtures/yield_context_sensitive` keeps both stdouts (`stock-stdout.txt` is
  stock's). With the `this` parameter left out, or the parameter annotated, both agree.

## Deliberate differences: bugs of roblox-ts that are fixed here

Not TypeScript 7 matters, listed here too so every difference from stock is in one place: the output fixes in [`differences.md`](differences.md), and one in
diagnostics.

- **A comment directive's error span.** Without `--allowCommentDirectives`, roblox-ts reports each `@ts-ignore`,
  `@ts-expect-error` and `@ts-nocheck` comment. Stock's `createDiagnosticWithLocation` gives that diagnostic the
  length `range.end` instead of `end - pos` (a roblox-ts bug), so a comment after the file's first character is
  underlined from the comment on, past it, to the end of the file once the comment is far enough down. This compiler
  underlines the comment (`rbxts_transform/src/compile.rs` `comment_directive_diagnostics`). Four files of roblox-ts's
  `src/diagnostics` show it (`noIndexWithoutCall.8`, `noLabeledStatement.2` and `.3`, `noPrivateIdentifier.3`): the
  same error, place and exit code, a shorter underline.

## Luau behaviour that roblox-ts output can meet

**Project rule: this compiler doesn't work around Luau behaviour.** Where stock's output meets the Luau behaviour below,
this compiler's does too: the `luau_o2` fixture pins it. Lune 0.10.5's Luau and Studio's differ in places, as noted.

- **Fast calls read a local argument late (by design).** Luau compiles a call of a builtin (`math.max`,
  `table.insert`, `bit32.bor`, `string.sub`, `tonumber`, `buffer.writestring`, …) with at most three arguments to a
  fast call, which at `--!optimize 2` reads a local argument after the later arguments ran. When a later argument
  reassigns that local through a closure, the builtin sees the new value; O0 and O1 (and JavaScript) see the old one.
  Roblox, asked about it, answered that this is known behaviour of fast calls, by design, and that binary operators
  can show the same effect; their advice, if it affects you: lower the optimisation level (`--!optimize 1`), or avoid
  non-lexical side effects on captured locals within a single expression. Studio (O2 by default for scripts; seen
  there with `table.insert`) and Lune agree:

  ```lua
  local a = 1
  local function rebind() a = 100; return 2 end
  print(math.max(a, rebind())) -- O0/O1: 2; O2: 100
  ```

  With four or more arguments the call is no fast call, and `select` is one only as `select(n, ...)` (Lune 0.10.5).
- **A numeric `for` from a `-0` start (reported to Roblox, no answer yet).** In Studio, at O2 and so by default, `i`
  starts at `0`, not `-0`, both for a constant start and for one that is `-0` only at runtime; O0 and O1 give `-0`.
  Lune 0.10.5 shows it only for a constant start (the engine versions differ):

  ```lua
  for i = -0, 0 do print(1 / i) end -- O0/O1: -inf; O2: inf (Studio and Lune)
  local box = { start = -0 }
  for i = box.start, 0 do print(1 / i) end -- O0/O1: -inf; O2: inf in Studio, -inf in Lune 0.10.5
  ```

  Stock's output has such loops from `--optimizedLoops` (`for (let i = -0; …)`, a `const` of `-0`, `0 * -1`) and
  from `$range`.
