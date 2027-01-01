# Measuring

Two questions, each with one command: how fast is the Luau that comes out, and how long does a build take. Both compare with
roblox-ts 3.0.0 from npm. You need Node 22 or newer, our compiler (`just build`) and once:

```sh
npm ci --prefix bench --ignore-scripts
```

GitHub runs both by hand (Actions, "bench") and whenever this folder changes. The tables are in the summary of the run, and in
its artifacts with every single number.

## The compiled Luau

`modules/typescript` has 25 small modules as games have them: an inventory, loot, quests, a state machine, pathfinding.
`modules/hand` has the same ones in strict Luau, as good as we can write them by hand: one loop instead of a chain, local
functions, no list where none is needed. If you can write one better, please do: we want to know what is possible.
`modules/drivers.luau` runs all versions with the same data and stops if one of them returns something else.

```sh
node bench/modules/run.mjs           # 3 minutes. Needs luau: https://github.com/luau-lang/luau/releases
node bench/modules/run.mjs --help    # single modules, other sizes, more passes, JSON
```

The versions take turns of about a millisecond, and the time of each is divided by that of its neighbour written by hand.
The table has the median of five such passes, over lists of 10, 100 and 1,000. The number after ± says how far a single pass
was off.

### In Roblox

What counts is Roblox itself. This needs [Rojo](https://rojo.space) 7, or take the artifact `place-for-roblox-studio` of a run on
GitHub:

```sh
node bench/modules/place.mjs         # writes target/bench/bench.rbxl
```

1. Open the file in Roblox Studio and press Play. Close other programs, and don't touch Studio while it measures.
2. After about a minute the table is on the screen and in Output (View, Output).
3. Click into the table, press Ctrl+A and Ctrl+C, and paste it into an issue. Add your processor. If that doesn't copy,
   copy it from Output.

It runs on the server with `--!optimize 2`, and once more with `--!native`, like a live game. Studio alone uses level 1.

## The builds

```sh
node bench/compile/run.mjs           # 10 to 20 minutes
node bench/compile/run.mjs --help    # one project, fewer rounds, a project of your own
```

It builds [slither](https://github.com/littensy/slither), the largest free game that we found for roblox-ts 3.0.0, and a generated
project of 1,624 files: the 25 modules for 60 features, with imports between them, services and controllers. Clean, again, after a
change of one file and of the file that most others import, and the same changes in watch mode. In watch mode the clock runs from the
save until the new Luau is there and the compiler says that it is done.

Both build the same code. Only the tsconfig differs, as [upgrading](../docs/upgrading.md) says. Our compiler reads it as TypeScript 7
does. The programs are started directly: with `npx rbxtsc` ours needs the start of Node on top, which stands below the table.

`just build` makes a program that is a little slower than the released one. For that one, `cargo build --release` and
`--rbxtsc target/release/rbxtsc`, as on GitHub.

## What the numbers don't say

- **Luau's program is not Roblox.** Its version is another one, calls into the engine don't exist there, and `Vector3` is its own
  vector type. With native code it also translates the runtime library, which Roblox doesn't.
- **Small modules are not a game.** Most of a frame goes to the engine. A module that is 10 % faster doesn't make a game 10 % faster.
- **`asyncLoading` is an outlier.** By hand it uses threads of Luau, in TypeScript promises. That costs microseconds for each, and
  what a game waits for takes milliseconds. So the table has the mean with it and without it.
- **A mean hides a lot.** If your game does what one of the modules does all day, look at that line.
- **Other programs disturb.** Ratios bear that better than times. Don't compare the seconds of two machines, or trust a
  difference that is smaller than what stands after ±.

## The steps of our build

```sh
cargo build --profile measure --bin rbxts-bench
cd <a project>
rbxts-bench load      # parsing and checking alone
rbxts-bench build     # everything
```
