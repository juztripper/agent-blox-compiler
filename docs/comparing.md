# Comparing with roblox-ts and JavaScript

For people who change the compiler: does a program still do what it should?

`just compare` compiles the programs in `tools/compare/programs` with roblox-ts and with this compiler, runs both in Lune,
each with its own runtime library, and the JavaScript in Node. It prints what differs from the verdict above each program:

```ts
//@ switch in a loop
//= fixed: `continue` in a `switch` continues the loop
```

| | what the program does here |
| --- | --- |
| no verdict | the same as with roblox-ts and in JavaScript |
| `fixed`, `allowed` | the same as in JavaScript. roblox-ts does something else, or refuses it |
| `kept` | the same as with roblox-ts, but not as in JavaScript |
| `own` | something else than both: the lines with `//>` |
| `refused` | an error with this code; `only here` if roblox-ts builds it |

A change that you didn't mean is a bug. For one that you did mean, `just compare --update` writes the new verdicts down:
read that diff, and put a reason in place of each `?`. A bug that you fix belongs in the set too, as a program that prints
something; `//@@ name` starts another module of it.

- `--only switch` runs the programs with this in their name, `--show` prints their Luau too, and a path runs a file of yours.
- `--random 7 --count 1000` writes programs from the seed 7, always the same ones, and prints those that do neither what
  JavaScript nor what roblox-ts does.
- `--roblox-ts 3.0.0` compares with another version from npm, or with one in a folder.
