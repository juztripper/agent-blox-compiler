# agent-blox-compiler

A TypeScript to Luau compiler for Roblox, for projects that AI agents work on. It has the same `rbxtsc` command as
[roblox-ts](https://github.com/roblox-ts/roblox-ts) and is many times faster.

It is a copy of [rbxts-rs](https://github.com/apemallet/rbxts-rs) 0.3.1, a port of roblox-ts to Rust that uses
[tsrs](https://github.com/oxc-project/tsrs) for the types. Almost everything here is the work of its authors. This copy adds:

- fixes for programs that compile and then do the wrong thing, in rbxts-rs and in roblox-ts,
- Luau that is closer to what a person would write,
- errors that say what to write instead.

[docs/differences.md](docs/differences.md) lists every difference from roblox-ts. If you want the original, use rbxts-rs.

## Install

```sh
npm install --save-dev https://github.com/juztripper/agent-blox-compiler/releases/latest/download/agent-blox-compiler.tgz
```

npm downloads the program for your system only: Windows, macOS, or Linux with glibc 2.28 or newer. Projects that come from
roblox-ts have a few lines to change: [docs/upgrading.md](docs/upgrading.md).

`rbxtsc build` and `rbxtsc -w` work as in roblox-ts. `rbxtsc check` only reports the errors, and `--json` gives each of them as
a JSON object, for agents and scripts: [docs/json.md](docs/json.md).

## Development

Install [rustup](https://rustup.rs), [just](https://just.systems), [cargo-nextest](https://nexte.st), Node and CMake.

```sh
just setup    # install the packages used by the tests (once)
just test     # run the tests
just ci       # run every check
```

Further reading: [internals](docs/internals.md), [design](docs/design.md),
[comparing with roblox-ts](docs/comparing.md), [ideas for faster Luau](docs/luau-ideas.md) and [updating tsrs](docs/tsrs.md).

A push to `main` tests the compiler on every system and builds, installs and tries its programs. To publish a version, set it in
`Cargo.toml`, run `cargo check` so that `Cargo.lock` follows, push, and when all is green draft a release on GitHub with the tag
`v<version>`. The packages are added to it by themselves.

## Credits

[rbxts-rs](https://github.com/apemallet/rbxts-rs) by apemallet, based on
[rbxts-rs/rbxts-rs](https://github.com/rbxts-rs/rbxts-rs) by Catargo, who wrote everything up to version 0.1.8, and on roblox-ts
itself. Released under the [MIT license](LICENSE), with third-party licenses in [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md).
