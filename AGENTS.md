# agent-blox-compiler

A TypeScript to Luau compiler for Roblox, in Rust: our copy of rbxts-rs, which is a port of roblox-ts. [README.md](README.md) says
what it is for, [`docs/internals.md`](docs/internals.md) how it works and where everything is.

## Rules

- **roblox-ts projects have to keep working.** The Luau does what roblox-ts's does. Differ where that makes games
  faster, errors clearer or fixes a bug, and list it in `docs/differences.md`.
- **A change of behaviour comes with a test that fails without it.** `RBXTS_RS_FIXTURE_UPDATE=1` writes the expected
  Luau of the fixtures again. Read that diff, and compare with roblox-ts's output where you didn't mean to differ.
- **Faster Luau is measured** before it goes in, not guessed: [`bench/README.md`](bench/README.md). With Luau's own program, and in
  Roblox if somebody can. Nobody has done that yet.
- **Windows, macOS and Linux.** Mind paths, letter case, links and file events. Tests make their folders in
  `rbxts_test_support::temp_dir()`.
- **Fix a flaky test, don't run it again.** With watch mode it can be a real bug.
- **This repository is public.** Try changes on real projects, but keep the names, code and output of private ones out
  of commits and issues.
- Plugins build on `rbxts_plugin`, and scripts on what `rbxtsc` takes and prints. Both are public interfaces.
- Keep docs short, and write them for people who use roblox-ts. Many are young or learn English: plain words, short sentences.
  `just links` finds dead links.

## In the code

- Every error says what to write instead: `suggestion(...)` in `shared/diagnostics.rs`. A test checks that.
- A variable's name comes from `transform_identifier_defined` or `local_identifier`, never from its text. One that Luau
  reserves (`end`, `type`) has another name in the output.
- A condition goes through `transform_condition`, a value through `transform_expression`. `is_used_as_statement` says whether
  anybody takes the value.
- Functions and imports can move up in their block, so go through `state.statements_in_order`, not the block's statements.
- The uses of a variable come from `references_in(state, symbol, block)`. The checker's own search reads the whole file.
- Luau's own compiler reads every file of a build. If it refuses one within Luau's limits, that is our mistake.
- The runtime library in `crates/rbxts_transform/include` also runs packages that roblox-ts built. Its specs are in
  `crates/rbxts_transform/tests/runtime`.
- A bug of roblox-ts that is fixed here has a file in the `stockfix` fixture, and in its `runtime` folder the results that
  JavaScript gives for the same calls.

## Commands

- `just setup`: once, for the packages that the tests need.
- `just build`: an optimized `rbxtsc` in `target/measure`, quicker to build than a release.
- `just test [filter]`: the tests.
- `just test-roblox-ts [ref]`: roblox-ts's own tests, built with rbxtsc. `tools/roblox-ts-commit` is the commit we are level with.
- `just compare`: whoever changes the output runs it: 2,000 programs against roblox-ts and JavaScript ([how](docs/comparing.md)).
- `just ci`: everything else. Run it before you call a change done. GitHub also runs the two above, each with its
  own version of Lune ([which](CONTRIBUTING.md#work-on-the-compiler)).
- `just licenses`: after a change of `Cargo.lock`, for the licenses that go with our programs.

## Commits and releases

- A commit's title says what changed for the user of the compiler: `fix: ...`, `feat: ...`, `perf: ...`. Its text says why.
- Others may work here too: use a git worktree of your own, and leave their branches alone.
- Publishing a version is up to the maintainer, who starts it on GitHub. [CONTRIBUTING.md](CONTRIBUTING.md#publish-a-version) has the steps.
- New versions of rbxts-rs: `git fetch https://github.com/apemallet/rbxts-rs main`, merge, write the fixtures again and read
  the diff. Their history is in ours.
- [`docs/tsrs.md`](docs/tsrs.md) has the steps to update tsrs, the type checker.
