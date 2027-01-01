# Other ways to install

Most projects should take the way on [the front page](../README.md#start).

## From source

You need [rustup](https://rustup.rs), a C and C++ compiler and, on macOS and Linux, CMake:

| | |
| --- | --- |
| Windows | Visual Studio or its Build Tools, with “Desktop development with C++”. The installer of rustup offers them |
| macOS | `xcode-select --install`, and CMake: `brew install cmake` |
| Debian, Ubuntu | `sudo apt install build-essential cmake` |
| Fedora | `sudo dnf install gcc-c++ cmake` |

```sh
rustup toolchain install 1.100.0 --profile minimal
cargo +1.100.0 install --locked rbxts_cli --git https://github.com/juztripper/agent-blox-compiler
```

This takes ten minutes or so. Afterwards `rbxtsc` works in every terminal. A project that has roblox-ts installed
[still takes that one](upgrading.md#3-install-it-and-build) for its scripts. The same command again updates this one, and
`cargo uninstall rbxts_cli` takes it away.

For Nix there is a [flake](../flake.nix), which comes from the original. We have not tried it.

## A program without npm

From the first release on, each [release](https://github.com/juztripper/agent-blox-compiler/releases) has a package for every
system, and checksums in `SHA256SUMS`. Unpack yours, for example `agent-blox-compiler-win32-x64.tgz`. It holds `rbxtsc`. On Linux
it needs glibc 2.28 or newer. With [GitHub's own program](https://cli.github.com) you can check that a package was built from this
repository:

```sh
gh attestation verify agent-blox-compiler-win32-x64.tgz --repo juztripper/agent-blox-compiler
```

## With plugins

[Plugins](../crates/rbxts_plugin/README.md) are compiled into `rbxtsc`, so a project that uses them builds its own. Copy the folder
[`templates/compiler`](../templates/compiler) and follow [its readme](../templates/compiler/README.md).

## Which one do I have?

`rbxtsc --build-info` prints the version and commit of this compiler, those of tsrs, the version of roblox-ts that it follows
and the plugins in it. The names start with `rbxts-rs`, as in the original. `rbxtsc --version` prints the version of roblox-ts,
because other tools ask for it.
