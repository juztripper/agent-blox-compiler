# Switch from roblox-ts

Your code stays as it is. Your `tsconfig.json` needs about five changes, because this compiler reads it as TypeScript 7 does. Nothing is final: [the way back](#the-way-back) is short.

**Stop here if your project has transformers,** which are the `plugins` in your tsconfig. Flamework 1 is one of them. They don't run here. [Plugins](../templates/compiler/README.md) are their replacement, and somebody has to write them in Rust.

**A new game?** Make it with `npm create roblox-ts`, and then do the steps below.

**An older project?** These steps are for one that builds with roblox-ts 3. Go there first, and repair what it reports:

```sh
npm install --save-dev roblox-ts@latest @rbxts/compiler-types@latest @rbxts/types@latest
```

With pnpm, yarn or Bun, use their commands here and below.

## 1. Make a branch

Commit what you have. Then:

```sh
git switch -c other-compiler
```

## 2. Change tsconfig.json

All of these are in `compilerOptions`.

| If you have | write |
| --- | --- |
| `"module": "commonjs"` | `"module": "preserve"` |
| `"moduleResolution": "Node"` | `"moduleResolution": "bundler"` |
| `"downlevelIteration": true` | nothing. Delete the line |
| `"baseUrl": "src"` | `"paths": { "*": ["./src/*"] }` |
| no `types` | `"types": ["types", "compiler-types"]` |
| no `rootDir` | `"rootDir": "src"` |

If you have `types` already, keep what is in it and add `"compiler-types"`. A Studio plugin has `["types/plugin", "compiler-types"]`.

This is the finished file of a game that was made with `npm create roblox-ts`. If you copy it, take your own other options over, such as an `include` or `jsx`. The last line is new: it keeps files beside `src`, such as an `eslint.config.ts`, out of the game.

```jsonc
{
  "compilerOptions": {
    // required
    "allowSyntheticDefaultImports": true,
    "jsx": "react",
    "jsxFactory": "React.createElement",
    "jsxFragmentFactory": "React.Fragment",
    "module": "preserve",
    "moduleResolution": "bundler",
    "noLib": true,
    "resolveJsonModule": true,
    "experimentalDecorators": true,
    "forceConsistentCasingInFileNames": true,
    "moduleDetection": "force",
    "strict": true,
    "target": "ESNext",
    "typeRoots": ["node_modules/@rbxts"],
    "types": ["types", "compiler-types"],

    // configurable
    "rootDir": "src",
    "outDir": "out",
    "paths": { "*": ["./src/*"] },
    "incremental": true,
    "tsBuildInfoFile": "out/tsconfig.tsbuildinfo"
  },
  "include": ["src"]
}
```

## 3. Install it and build

Both programs are called `rbxtsc`, so take the other one out first:

```sh
npm uninstall roblox-ts
```

Now install this one, as [the front page](../README.md#start) says, and build as before:

```sh
npm run build
```

Other people in your team, and a server that builds your game, have to install it too.

**Not sure which one runs?** `rbxtsc --build-info` prints some versions here. The first is 1.0.0 or higher, and is called `rbxts-rs-version`, as in the original. roblox-ts answers “Unknown arguments”. The scripts in your `package.json` take roblox-ts for as long as it is in `node_modules`.

## 4. If it reports errors

TypeScript 7 finds some mistakes that TypeScript 5 did not. These are the usual ones after a switch:

| The error | What to do |
| --- | --- |
| TS2349 or TS2351 at something from `import * as Foo` | Write `import Foo from "@rbxts/foo"`. The package exports one value, such as a class. roblox-ts takes this too. |
| TS2307, “Cannot find module”, for a path inside of a package | The `exports` in the package.json of that package don't have this path. Import one that they have. |
| “This generic expects one value, but LuaTuple represents multiple returns” | A call such as `store.GetAsync(key)` returns several values. In `Promise.try(() => …)`, `Promise.promisify`, an `async` function or your own helper that takes `() => T`, write `store.GetAsync(key)[0]`. roblox-ts 3.0.0 builds it without, its `master` no longer does. |
| TS2304, “Cannot find name”, for a global of a package | Add the package to `types`. The name is its folder in `node_modules/@rbxts`. `"types": ["*"]` takes all of them, as TypeScript 5 did. |
| TS5102 or TS5108, an option “has been removed” | Delete the option, or look into the table above. |
| TS6059, a file “is not under 'rootDir'” | Add `"include": ["src"]` to the tsconfig, outside of `compilerOptions`. |
| `"module" must be commonjs` | This comes from roblox-ts, which still runs. See [step 3](#3-install-it-and-build). |
| `Invalid "tsconfig.json" configuration!` with `"module" must be "preserve"` | This comes from here. [Step 2](#2-change-tsconfigjson) is what you need. The link under it leads to the page of roblox-ts, which says the opposite. |
| `tsconfig plugin "…" is not compiled into this toolchain` | The project uses a transformer. See the top of this page. |

Is it something else, and the code worked before? Look for it in [all differences](differences.md). If it is not there, [tell us](https://github.com/juztripper/agent-blox-compiler/issues).

## 5. Look at your editor

The editor does not use this compiler. It checks your code with the `typescript` package, and version 5 of it reads the new tsconfig well:

```sh
npm install --save-dev typescript@5
```

With version 7 the editor reports an error at each loop over a `Map` or a `Set` (TS2802). That comes from `@rbxts/compiler-types`, which is made for TypeScript 5. `rbxtsc` repairs it while it reads the package, and the editor does not.

## The way back

1. Commit what you have, and go back to your old branch. Your old `tsconfig.json` and `package.json` are there.

   ```sh
   git switch -
   npm install
   ```

2. Did you write code on the new branch? Bring it over, and install packages that you added there once more:

   ```sh
   git restore --source other-compiler --staged --worktree src
   ```

3. **Delete the folders `out` and `include`.** In `include`, the files of roblox-ts 3.0.0 end in `.lua`, and the ones from here in `.luau`. If both stay there, your game has two runtime libraries.
4. Build with roblox-ts.
5. Look through the new code. Some code is right only here. roblox-ts reports some of it, and some just does something else. Look for:
   - a `continue` inside a `switch`, which leaves only the `switch` there
   - a function that is called above its declaration, which is `nil` there
   - `list.push(...values)`, and variables called `end` or `type`, which are errors there
   - anything else in [the list of fixed bugs](differences.md#bugs-that-are-fixed-here) that you rely on
6. If you publish packages: one with generators that was built here does not run in a roblox-ts project. Build it again.

## How errors look

In a terminal they have colors and show the code. In a pipe, or with `NO_COLOR`, each is a plain line, `file(line,col): error TSnnnn: message`, as with `tsc`. `FORCE_COLOR` brings the colors back. For scripts there is [`--json`](json.md).
