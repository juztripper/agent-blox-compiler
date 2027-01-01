# Your own rbxtsc, with plugins

roblox-ts has transformers, and this compiler has plugins. They are written in Rust and are a part of the program, so a project
that uses plugins builds its own `rbxtsc`. This folder is all that it needs. Without plugins you don't need it:
[install the normal one](../../README.md#start).

It takes up to ten minutes the first time, and then only when you change something here. Everybody in your team builds it once,
and so does your CI.

## Set it up

**1. Get the tools:** [rustup](https://rustup.rs), a C and C++ compiler and, on macOS and Linux, CMake.
[What that is on your system](../../docs/installing.md#from-source). Then:

```sh
rustup toolchain install 1.100.0 --profile minimal
```

**2. Copy this folder into your project** and call it `compiler`. Copy [`Cargo.lock`](../../Cargo.lock) from the top of this
repository into it too: then you build with the same versions of everything that we tested.

Before our first [release](https://github.com/juztripper/agent-blox-compiler/releases) is out, the tag in `Cargo.toml` does not exist.
Write `branch = "main"` in place of `tag = "…"`, in both lines.

**3. Add your plugin.** A small one is a file beside `src/main.rs`. Let's say it is `src/stamp.rs`, and has a `pub struct Stamp`:

```rust
mod stamp;

fn main() -> std::process::ExitCode {
    rbxts_cli::Cli::new()
        .plugin(stamp::Stamp)
        .run()
}
```

Keep the two lines about the allocator above it: they make builds faster. To try it, take
[this example](../../crates/rbxts_plugin/tests/support/stamp.rs). It also needs `serde_json = "1"` under `[dependencies]`, and
writes a small `stamp-report.json` into your project.

A plugin of somebody else is one more line in `Cargo.toml`. It has to be made for the same version of this compiler.

```toml
their_plugin = { git = "https://github.com/them/their-plugin", tag = "v1.0.0" }
```

**4. Turn it on** in your tsconfig, with the name that the plugin has there, next to its options:

```jsonc
"plugins": [{ "transform": "rbxts-transform-stamp" }]
```

**5. Build it,** from the folder of your project. At the end it names the plugins that are in it:

```sh
cargo +1.100.0 run --release --manifest-path compiler/Cargo.toml --target-dir compiler/.target -- --build-info
```

**6. Use it** in your `package.json`:

```json
"scripts": {
	"build": "cargo +1.100.0 run -q --release --manifest-path compiler/Cargo.toml --target-dir compiler/.target -- build",
	"watch": "cargo +1.100.0 run -q --release --manifest-path compiler/Cargo.toml --target-dir compiler/.target -- -w"
}
```

`cargo run` first looks whether something in `compiler` has changed. If so, it builds the program again. What stands behind the
last `--` goes to `rbxtsc`. Keep the dot in `.target`: without it TypeScript takes files in there for a part of your game.

**7. Commit the folder,** with `Cargo.lock`. `compiler/.target` stays out of git. It takes about 400 MB, and it is what your CI
should keep in its cache.

## Write a plugin

[What a plugin can do](../../crates/rbxts_plugin/README.md), and [why it works like that](../../docs/design.md#plugins).
`rbxtsc --build-info` lists the plugins in a program.

## Take a newer version

Write its tag into both lines of `Cargo.toml`, copy its `Cargo.lock`, and take the version in its `rust-toolchain.toml` for the
commands above if it is another one. Plugins can need changes, because what they use can change with each version.
