<p align="center"><picture>
<source media="(max-width: 600px)" srcset="docs/pictures/banner-phone.webp">
<img src="docs/pictures/banner.webp" width="100%" alt="agent-blox-compiler. A small window says “rbxtsc build, 0.22 s”. Under it a shore made of blocks at night, a bakery with its lights on, and a moon in the shape of a c over calm water.">
</picture></p>

<p align="center">TypeScript to Luau for Roblox, with the command of roblox-ts.<br>A whole build takes about a tenth of the time, and errors say what to write.</p>

<p align="center"><sub><a href="docs/upgrading.md">Switch</a> &nbsp;·&nbsp; <a href="docs/differences.md">Differences</a> &nbsp;·&nbsp; <a href="CONTRIBUTING.md">Take part</a> &nbsp;·&nbsp; <a href="LICENSE">License</a></sub></p>

## Start

For everybody who uses [roblox-ts](https://github.com/roblox-ts/roblox-ts). You can use it without [agent-blox](https://github.com/juztripper/agent-blox), our template for building games with an AI agent. If you write Luau yourself, you do not need it.

The first [release](https://github.com/juztripper/agent-blox-compiler/releases) will make this one line of npm, for Windows, macOS and Linux. Until it is there, build it yourself in about ten minutes. You need [rustup](https://rustup.rs), a C and C++ compiler and, on macOS and Linux, CMake: [how to get them](docs/installing.md#from-source).

```sh
rustup toolchain install 1.100.0 --profile minimal
cargo +1.100.0 install --locked rbxts_cli --git https://github.com/juztripper/agent-blox-compiler
```

Your tsconfig needs [some changes](docs/upgrading.md), in a new game too. Then `rbxtsc build` and `rbxtsc -w` work as before.

## Is this rbxts-rs?

It is a copy of [rbxts-rs](https://github.com/apemallet/rbxts-rs) 0.3.1 by apemallet, which began as [rbxts-rs/rbxts-rs](https://github.com/rbxts-rs/rbxts-rs) by Catargo and uses [tsrs](https://github.com/oxc-project/tsrs) for the types. The speed is theirs, and so is most of the work. The copy adds:

- **Errors that say what to write,** for example for `setTimeout`, `.length`, `Math` and `JSON`.
- **`rbxtsc check` and `--json`,** for people in a hurry and for agents.
- **More fixes.** A function that is called above its declaration is one of them.
- **Plainer Luau,** with fewer helper variables.

AI agents wrote most of these. You want the original? Take it, it is just as fast. Both read the same tsconfig, so it is also your way out if this copy ever stops.

## Less waiting

<p><picture>
<source media="(max-width: 600px)" srcset="docs/pictures/race-phone.webp">
<img src="docs/pictures/race.webp" width="100%" alt="Two lines in the night sky, as long as a whole build takes. agent-blox-compiler: 0.22 seconds. roblox-ts 3.0.0: 2.8 seconds.">
</picture></p>

|  | roblox-ts 3.0.0 | this one |
| --- | --- | --- |
| Whole build, 255 files | 2.8&nbsp;s | 0.22&nbsp;s |
| Whole build, 1,624 files | 7.2&nbsp;s | 1.0&nbsp;s |
| Saving one file, with `-w` | 0.87&nbsp;s | 0.15&nbsp;s |
| Saving the file that most others import, with `-w` | 1.4&nbsp;s | 0.20&nbsp;s |
| Memory | 369&nbsp;MB | 81&nbsp;MB |

<sub>[slither](https://github.com/littensy/slither), an open-source game, and a generated project with 1,624 files. The middle of 5 rounds, both compilers in turns, on GitHub’s Windows machine with 4 cores. [How to measure](bench/README.md).</sub>

What gets shorter is your waiting, not your frames. 25 small game modules take 1.2 times as long as the same ones written by hand in Luau, and 1.3 times with roblox-ts. That was measured outside of Roblox.

## It compiled. Then it did the wrong thing.

The ghost cannot be hit:

```ts
for (const enemy of wave) {
  switch (enemy.kind) {
    case "ghost":
      continue; // cannot be hit
  }
  print(`${enemy.name} is hit`);
}
```

<p><picture>
<source media="(max-width: 600px)" srcset="docs/pictures/ghost-phone.webp">
<img src="docs/pictures/ghost.webp" width="100%" alt="Two small islands by moonlight, with a ghost and a zombie made of blocks on each. With roblox-ts 3.0.0 both have a label that says “Hit”. With agent-blox-compiler only the zombie has one.">
</picture></p>

roblox-ts reports no error. Its `continue` leaves the `switch`, and the loop goes on to `print`. rbxts-rs fixed this one first, and the copy keeps it.

[One list](docs/differences.md) has the differences that we know, with what roblox-ts does and what happens here. It ends with [what TypeScript 7 changes](docs/differences.md#typescript-7).

## Errors that say what to write

<p><picture>
<source media="(max-width: 600px)" srcset="docs/pictures/hint-phone.webp">
<img src="docs/pictures/hint.webp" width="100%" alt="An error in a window over the sea at night. src/shop.ts, line 7: Cannot find name 'setTimeout'. Write task.delay(seconds, callback). It takes seconds, not milliseconds.">
</picture></p>

`rbxtsc check` only looks for errors and writes no files. With `--json` each error is [one line for programs](docs/json.md), and that is what agents read.

## Luau that you can read

You meet it in stack traces and in the profiler. This is `const gold = save?.gold ?? 0`:

```lua
-- roblox-ts 3.0.0, rbxts-rs 0.3.1
local _result = save
if _result ~= nil then
  _result = _result.gold
end
local _condition = _result
if _condition == nil then
  _condition = 0
end
local gold = _condition

-- agent-blox-compiler
local gold = save and save.gold or 0
```

## Before you switch

- **TypeScript transformers do not run here.** Flamework 1 is one of them. [Plugins](templates/compiler/README.md) are their replacement. They are written in Rust, and you build your own `rbxtsc` with them.
- **Nobody has run its output in Roblox yet.** It passes roblox-ts’s own tests, outside of Roblox. Try it on a branch.
- **It checks like TypeScript 7,** not 5. You may see errors that you did not see before.
- **You can go back, with some care.** Undo the tsconfig, and delete `out` and `include`. Then look at code that is right only here, such as `list.push(...values)`, or a `continue` in a `switch`. A package with generators that was built here does not run in a roblox-ts project. [Step by step](docs/upgrading.md#the-way-back).

<sub>[MIT license](LICENSE), [licenses of others](THIRD-PARTY-NOTICES.md), [letters and pictures](docs/pictures/README.md)<br>Not affiliated with, endorsed or sponsored by Roblox Corporation, nor by roblox-ts.</sub>
