# Take part

**The best help: build your project with it, and say what is different.** If a program does something else than with roblox-ts, and it is not in [the list](docs/differences.md), that is a bug. [Open an issue](https://github.com/juztripper/agent-blox-compiler/issues) with the TypeScript, as short as you can make it.

## Work on the compiler

Install [rustup](https://rustup.rs), [just](https://just.systems), [cargo-nextest](https://nexte.st), Node and CMake.

```sh
just setup    # install the packages used by the tests (once)
just test     # run the tests
just ci       # run every check
```

Read on: [AGENTS.md](AGENTS.md) for people and agents, [internals](docs/internals.md), [design](docs/design.md), [comparing with roblox-ts](docs/comparing.md), [ideas for faster Luau](docs/luau-ideas.md), [updating tsrs](docs/tsrs.md), [measuring](bench/README.md).

`just links` finds dead links in the texts. Anything about security goes [here](SECURITY.md), and [this](CODE_OF_CONDUCT.md) is how we treat each other.

## Publish a version

A push to `main` tests the compiler on every system and builds, installs and tries its programs. To publish a version:

1. Set it in `Cargo.toml` and, as the tag, in `templates/compiler/Cargo.toml`. Run `cargo check`, so that `Cargo.lock` follows.
2. Say in [CHANGELOG.md](CHANGELOG.md) what is new.
3. Push, and wait until all is green.
4. Draft a release on GitHub with the tag `v<version>`. The packages are added to it by themselves.
