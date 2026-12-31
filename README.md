# rbxts-rs

[![TypeScript](https://img.shields.io/badge/dynamic/toml?url=https%3A%2F%2Fraw.githubusercontent.com%2Fapemallet%2Frbxts-rs%2Fmain%2FCargo.toml&query=%24.workspace.dependencies.tsrs_core.tag&label=TypeScript&logo=typescript&logoColor=white&color=3178c6)](https://github.com/oxc-project/tsrs/releases)
[![Release](https://img.shields.io/github/v/release/apemallet/rbxts-rs?label=release)](https://github.com/apemallet/rbxts-rs/releases/latest)
[![npm](https://img.shields.io/npm/v/rbxts-rs)](https://www.npmjs.com/package/rbxts-rs)
[![CI](https://img.shields.io/github/actions/workflow/status/apemallet/rbxts-rs/ci.yml?branch=main&label=CI)](https://github.com/apemallet/rbxts-rs/actions/workflows/ci.yml)
[![License](https://img.shields.io/github/license/apemallet/rbxts-rs)](LICENSE)

A TypeScript to Luau compiler for Roblox, written in Rust. A descendant of
[roblox-ts](https://github.com/roblox-ts/roblox-ts) with the same `rbxtsc` command, many times faster.

| A game with 1,410 output files | roblox-ts | rbxts-rs |
| --- | --- | --- |
| Clean build | 14 to 20 s | 2 s |
| Rebuild after saving a file | 7 s | 0.3 s |
| Rebuild after saving a file that many others import | 14 s | 1.1 s |

Type checking uses [tsrs](https://github.com/oxc-project/tsrs), the Rust port of TypeScript 7.

## Project goals

- **Compatible with roblox-ts projects.** Switching over takes a few lines, and every difference is in
  [this list](docs/differences.md).
- **Better than roblox-ts where possible:** faster builds, faster Luau, clearer errors and fewer bugs.
- **Simple installation** on Windows, macOS and Linux.
- **Support for npm, pnpm and Bun**, including [workspaces](docs/workspaces.md).
- **Active maintenance.** Bug reports and requests are welcome in the
  [issues](https://github.com/apemallet/rbxts-rs/issues).

## Installation

Remove `roblox-ts` and install `rbxts-rs`, here with npm:

```sh
npm uninstall roblox-ts
npm install --save-dev rbxts-rs
```

[Update your tsconfig](docs/upgrading.md) for TypeScript 7, then use `rbxtsc` as usual:

```sh
rbxtsc build
rbxtsc -w
rbxtsc check    # only report errors, and write nothing
```

Coding agents and other programs get every error as a JSON object with [`--json`](docs/json.md).

Nix, standalone programs and building from source are covered in [other ways to install](docs/installing.md).

**Transformers:** TypeScript transformers such as Flamework are not supported.
[Plugins](crates/rbxts_plugin/README.md) are written in Rust and compiled into `rbxtsc` instead.

## Development

`nix develop`, or [direnv](https://direnv.net) with `direnv allow`, provides all the tools. Without Nix, install
[rustup](https://rustup.rs), [just](https://just.systems), [cargo-nextest](https://nexte.st), Node and CMake.

```sh
just setup    # install the packages used by the tests (once)
just test     # run the tests
just ci       # run every check a pull request needs to pass
```

Further reading: [internals](docs/internals.md), [design](docs/design.md) and [updating tsrs](docs/tsrs.md).

## Credits

Based on [rbxts-rs/rbxts-rs](https://github.com/rbxts-rs/rbxts-rs) by Catargo, who wrote everything up to version 0.1.8,
and on roblox-ts itself. Released under the [MIT license](LICENSE), with third-party licenses in
[THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md).
