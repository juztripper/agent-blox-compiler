# Take part

**The best help: build your project with it, and say what is different.** If a program does something else than with roblox-ts, and it is not in [the list](docs/differences.md), that is a bug. [Open an issue](https://github.com/juztripper/agent-blox-compiler/issues) with the TypeScript, as short as you can make it.

## Work on the compiler

Install [rustup](https://rustup.rs), a C and C++ compiler, CMake ([how](docs/installing.md#from-source)), [just](https://just.systems), [cargo-nextest](https://nexte.st) and Node.

```sh
just setup    # install the packages used by the tests (once)
just test     # run the tests
just ci       # run them, and check format, links and licenses
```

GitHub also runs two larger sets:

- `just test-roblox-ts`, the tests of roblox-ts itself. They need [Rojo](https://github.com/rojo-rbx/rojo/releases/tag/v7.4.4) and [Lune 0.8.8](https://github.com/lune-org/lune/releases/tag/v0.8.8). With a newer Lune some of them fail.
- `just compare`, 2,000 small programs. They need a [newer Lune](https://github.com/lune-org/lune/releases/tag/v0.11.2): `just compare --lune <path>`.

Read on: [AGENTS.md](AGENTS.md) for people and agents, [internals](docs/internals.md), [design](docs/design.md), [comparing with roblox-ts](docs/comparing.md), [ideas for faster Luau](docs/luau-ideas.md), [updating tsrs](docs/tsrs.md), [measuring](bench/README.md).

Anything about security goes [here](SECURITY.md), and [this](CODE_OF_CONDUCT.md) is how we treat each other.

## Publish a version

1. Write the version into `Cargo.toml` and, with a `v` before it, as the tag into `templates/compiler/Cargo.toml`. Run `cargo check`, so that `Cargo.lock` follows, and `just licenses`.
2. Say in [CHANGELOG.md](CHANGELOG.md) what is new.
3. Push to `main`, and wait until all is green.
4. On GitHub, open "Actions", choose "release" on the left and press "Run workflow".

That tests everything once more, builds the program for each system, installs and tries it, and only then publishes the release with its tag. It takes about twenty minutes. If a step is red, nothing is published: repair it and press again.

**After the first release,** say on the front page how to install it with npm, in place of building it. The line for that is in the text of the release. Then the note about `branch = "main"` in [the template](templates/compiler/README.md) can go.
