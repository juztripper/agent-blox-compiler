# Changelog

## 1.0.0-rc.1

The first version of agent-blox-compiler, and everything that it does other than [rbxts-rs 0.3.1](https://github.com/apemallet/rbxts-rs/releases/tag/v0.3.1),
which it is a copy of. [Differences from roblox-ts](docs/differences.md) explains most of these lines.

### Programs that did the wrong thing

Both roblox-ts and rbxts-rs 0.3.1 built these, and then the game did something else than the TypeScript says.

**Functions and classes**

- A function can be called above its declaration, and declared after a `return`. It was `nil`.
- `return () => …` inside `try`, `catch` or `finally` arrives. The function was lost.
- A property reads the variable around the class, not a parameter of the constructor with the same name.
- Properties are set after `super(…)`, also if it stands in an `if`.
- A function that is assigned to a method gets its `self`.

**Loops and lists**

- `continue` in a `do … while` no longer skips the condition. Some of these loops never ended.
- A variable named like the one of the `for` loop no longer changes the counter.
- `forEach`, `map`, `filter` and the like visit what was in the list at the start, not what the callback adds.
- `list[0]` of an `ArrayLike` and `0 in list` mean the first item.
- `do { … } while (!done())` can stand before a line that starts with `(`. The script did not load.

**Errors, promises, generators**

- A thrown value arrives as it was. Each `await`, `finally` or second `throw` put a script position before the text, and made a
  text out of a number.
- A generator is closed when a loop leaves it early, and its `finally` runs.
- A generator can wait, for example with `task.wait`, and can have `...rest`. `yield*` works with lists, sets, maps and strings.
- `next()` without a value gives the generator `undefined`. Before, it gave nothing at all, which could be an error.
- Several `Promise.delay(1)` end in the order in which they began. The last one was first.
- `finally` of an async function runs when it is cancelled. An error in the `finally` of a promise no longer hits somebody else.

**Names and modules**

- `import { count }` sees what its module changes later, and is loaded before the code that uses it.
- `export let [a, b] = …` exports both, and `export * from` no longer replaces what the file exports itself.

**Only in rbxts-rs 0.3.1**

- A variable called `_` had a wrong value in the callback of `forEach`, `filter`, `find` and `some`. So had a parameter called `_k` in
  `map((_k) => …)`, and one called `_i` in `findIndex((_i) => …)`. roblox-ts never did this.
- `[...list, item]` has the values of the list and nothing else. It took the other fields and the metatable of the list with it.

### Programs that did not build

- `list.push(...values)` and `list.unshift(...values)`.
- Variables, functions and imports called `end`, `type`, `table`, `größe` or `$value`.
- `const { Body, ...rest } = response` with a type from `@rbxts/types`, and `with { type: "json" }` after an import.
- Typings that return one value or several, as those of jecs, charm, vide and sift do. This built with roblox-ts 3.0.0.

### Errors

- TypeScript's errors about what Roblox does not have say what to write: `.length`, `setTimeout`, `Math`, `JSON` and many more.
- A forgotten `await` and a list that is sorted as in JavaScript get the line that is right, with your own names.
- A type error in one file no longer hides what roblox-ts does not support in another file. In the same file it still does.
- A file that Luau can't load is an error of the build, for example one with more than 200 local variables. Before, it failed in
  the game.
- Mistakes in the tsconfig have a line, and say which option is wrong.
- Where one value is expected and a call returns several, as in `Promise.try(() => store.GetAsync(key))`, the error says to write
  `store.GetAsync(key)[0]`.
- In the game, an error in an async function comes with the stack trace of the place that threw it.

### Luau

- Loops that count are loops of Luau, and `while` loops have no helper variables.
- `switch` is an `if … elseif … else` where that is possible, and a `try` with only a `catch` is a `pcall`.
- `part?.Name` is `part and part.Name`, `n ?? 1` is `n or 1`, and `if (a && b)` has no variables in between.
- `const f = () => …` is a `local function f`, so the function has a name in stack traces and in the profiler.
- `const ids = list.map(…)` fills `ids` itself. `reduce`, `new Set(list.map(…))`, `new Map(list.map(…))` and
  `list.filter(…).size()` are one loop.
- `new` makes a simple object in one step, and `super.move()` is `Animal.move(self)`.
- An async function takes half the time to call. Measured with Luau alone, outside of Roblox.
- `/** @native */` above a function compiles it to machine code. Functions that calculate with `Vector3` get types there.
- The first line of each file says which source it comes from.

### Tools

- `rbxtsc check` only looks for errors and writes nothing.
- `--json` prints each error as [one line for programs](docs/json.md).
- [Benchmarks](bench/README.md) that anybody can run, and `just compare`, which runs 2,000 small programs with roblox-ts, with
  this compiler and as JavaScript.
- The npm package is called `agent-blox-compiler`, and comes from the releases of this repository.
- [A project's own compiler](templates/compiler/README.md), with plugins, is a small package for Cargo. The launcher that
  downloaded a program is gone.

---

# Before the copy: rbxts-rs

What follows is the history of [rbxts-rs](https://github.com/apemallet/rbxts-rs) by apemallet, as it was written there. Versions up
to 0.1.8 are in [rbxts-rs/rbxts-rs](https://github.com/rbxts-rs/rbxts-rs) by Catargo.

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
