# agent-blox-compiler

A TypeScript to Luau compiler for Roblox in Rust: our copy of rbxts-rs, a descendant of roblox-ts. The README says what it aims for,
[`docs/internals.md`](docs/internals.md) how it works and where everything is.

## Rules

- **roblox-ts projects have to keep working.** The Luau does what roblox-ts's does. Differ where that makes games
  faster, errors clearer or fixes a bug, and list it in `docs/differences.md`.
- **A change of behaviour comes with a test that fails without it.** `RBXTS_RS_FIXTURE_UPDATE=1` writes the expected
  Luau of the fixtures again. Read that diff, and compare with roblox-ts's output where you didn't mean to differ.
- **Faster Luau is measured in Roblox** before it goes in, not guessed.
- **Windows, macOS and Linux.** Mind paths, letter case, links and file events. Tests make their folders in
  `rbxts_test_support::temp_dir()`.
- **Fix a flaky test, don't run it again.** With watch mode it can be a real bug.
- **This repository is public.** Try changes on real projects, but keep the names, code and output of private ones out
  of commits and issues.
- Plugins build on `rbxts_plugin`, and scripts on what `rbxtsc` takes and prints. Both are public interfaces.
- Keep docs short, and write them for people who use roblox-ts.

## Commands

- `just setup`: once, for the packages that the tests need.
- `just build`: an optimized `rbxtsc` in `target/measure`, quicker to build than a release.
- `just test [filter]`: the tests.
- `just test-roblox-ts [ref]`: roblox-ts's own tests, built with rbxtsc. `tools/roblox-ts-commit` is the commit we are level with.
- `just ci`: every check. Run it before you call a change done.

## Commits and releases

- A commit's title says what changed for the user of the compiler: `fix: ...`, `feat: ...`, `perf: ...`. Its text says why.
- Others may work here too: use a git worktree of your own, and leave their branches alone.
- A tag `v<version>` publishes a version that games install. Push one only when the maintainer asks for a release. The README
  has the steps.
- New versions of rbxts-rs: `git fetch https://github.com/apemallet/rbxts-rs main`, merge, write the fixtures again and read
  the diff. Their history is in ours.
- [`docs/tsrs.md`](docs/tsrs.md) has the steps to update tsrs, the type checker.
