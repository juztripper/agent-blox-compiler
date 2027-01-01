# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

The first version of this copy. [docs/differences.md](docs/differences.md) has every difference from roblox-ts with its reason.

### Your code does what JavaScript does

Where roblox-ts 3.0.0 builds these without a word:

- `continue` in a `switch`, `default` before other cases, and functions used above their declaration work
- `list.forEach(…)` and the like visit what was in the list at the start, whatever the callback adds
- `finally` runs when a loop leaves its generator or an async function is cancelled, and a generator can wait
- a value that is thrown again arrives as it was
- an import sees later changes of an exported variable, and `import(…)` in a function works between modules that import each other
- properties of a subclass are set after `super(…)`, wherever it stands
- a file that Luau can't load is an error of the build, not of the game

### More of TypeScript

- `list.push(...values)`, names that Luau reserves (`end`, `type`), and functions that are given to a method
- `/** @native */` above a function compiles it to machine code, with types for its vectors

### Errors

- every error of every file at once, with what to write instead: `items.size()` for `items.length`
- `rbxtsc check` writes no files, and `--json` prints errors as objects
- new: `Promise.try(() => store.GetAsync(key))`, which roblox-ts 3.0.0 builds, is an error. Write `store.GetAsync(key)[0]`

### Luau

- shorter and plainer: `a and a.b` for `a?.b`, `if … elseif` for `switch`, `pcall` for `try` and `catch`, `for i = 0, n - 1`, and
  functions have their names in stack traces
- faster where it was measured: small callbacks, `reduce`, `new Map(list.map(…))`, `[...list, item]`, making instances, async
  functions. [bench](bench/README.md) compares 25 modules with Luau written by hand
- private methods stay methods. As functions they were faster, but specs and subclasses could no longer replace them

## [0.3.1](https://github.com/apemallet/rbxts-rs/compare/v0.3.0...v0.3.1) - 2026-12-30

### Features

- an install downloads the program for its own system only, 8 MB instead of 40. The programs are in packages of their
  own, such as `@rbxts-rs/linux-x64`, which `rbxts-rs` depends on

## [0.3.0](https://github.com/apemallet/rbxts-rs/compare/v0.2.0...v0.3.0) - 2026-12-29

Level with roblox-ts's `master` of December. New errors can stop a build that passed before, where a `LuaTuple` was
taken for one value.

### Features

- *(transform)* errors about unsupported syntax say what to write instead
- *(transform)* errors where a `LuaTuple` is taken for one value
- *(transform)* roblox-ts's December evaluation order, tuples and loops
- errors about the Rojo project say what to change, and a build stops before it cleans a user's file

### Fixes

- a Rojo project among the sources is read there, not from its copy in the output folder
- *(transform)* an import keeps the path that it was resolved through
- *(cli)* a change of a file's metadata alone starts no build
- a folder that is already gone when a build cleans up is no error

### Performance

- *(transform)* lists are copied with `table.clone`
- *(transform)* small callbacks of lists, sets and maps are written into their loops
- *(transform)* components read from an import are not stored in a variable

## [0.2.0](https://github.com/apemallet/rbxts-rs/releases/tag/v0.2.0) - 2026-12-29

### Features

- *(cli)* show what a build did, in a terminal ([#14](https://github.com/apemallet/rbxts-rs/pull/14))
- a package for npm, pnpm and Bun in every release ([#8](https://github.com/apemallet/rbxts-rs/pull/8))
- a Nix flake ([#13](https://github.com/apemallet/rbxts-rs/pull/13))
- take packages from the root of a workspace ([#5](https://github.com/apemallet/rbxts-rs/pull/5))
- a compiler per project, and types through linked packages
- compile roblox-ts projects with a compiler written in Rust
- use the published compiler-types as they are ([#6](https://github.com/apemallet/rbxts-rs/pull/6))

### Fixes

- *(cli)* rebuilds are neither held back nor started twice ([#16](https://github.com/apemallet/rbxts-rs/pull/16))
- name the cache file so that ignore rules for .tsbuildinfo cover it ([#10](https://github.com/apemallet/rbxts-rs/pull/10))
- watch mode on Linux, tested on every system ([#7](https://github.com/apemallet/rbxts-rs/pull/7))
- follow relative links that are reached through a junction

### Build

- use the official tsrs instead of a fork of it ([#2](https://github.com/apemallet/rbxts-rs/pull/2))
- update tsrs to 7.1.0
- update Rust to 1.100
