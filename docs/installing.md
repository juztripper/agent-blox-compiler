# Other ways to install

Most projects should use the [npm package](../README.md#install).

## Standalone programs

Every [release](https://github.com/juztripper/agent-blox-compiler/releases) has a package for each system, with checksums in
`SHA256SUMS`. Unpack the one for yours, for example `agent-blox-compiler-win32-x64.tgz`: it holds `rbxtsc`.

## From source

Requires [rustup](https://rustup.rs), a C and C++ compiler and, on macOS and Linux, CMake.

```sh
rustup toolchain install 1.100.0 --profile minimal
cargo +1.100.0 install --locked --git https://github.com/juztripper/agent-blox-compiler rbxts_cli
```

The Rust version has to match `rust-toolchain.toml`.

## With plugins

[Plugins](../crates/rbxts_plugin/README.md) are compiled into `rbxtsc`, so projects that use them need their own build.
Copy `templates/compiler` and follow [the readme there](../templates/compiler/README.md). The template still builds
version 0.1.8 of the original project.

## Checking a build

`rbxtsc --build-info` prints the versions and commits of this compiler (as `rbxts-rs`) and of tsrs, the supported roblox-ts version and the
included plugins. `rbxtsc --version` prints the roblox-ts version, just like roblox-ts does.
