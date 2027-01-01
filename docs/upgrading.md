# Moving a roblox-ts project to rbxts-rs

rbxts-rs reads a tsconfig as TypeScript 7.1 does and does not emulate TypeScript 5's rules (`tsrs.md`, "rbxts-rs
follows TypeScript 7.1"). A project made by `npx rbxtsc init` needs these changes, most of them to its
tsconfig's `compilerOptions`:

- **`types`:** add `"types": ["types", "compiler-types"]`, plus any other package of `typeRoots` whose globals the
  project uses. TypeScript 7 no longer loads the type-root packages by itself. The names are relative to `typeRoots`,
  as roblox-ts checks them. `"types": ["*"]` loads every type-root package, as TypeScript 5 did.
- **`baseUrl`:** remove it (TS5102). For `"baseUrl": "src"`, write `"paths": { "*": ["./src/*"] }`; `paths` entries
  are relative to the tsconfig.
- **`module` / `moduleResolution`:** `"module": "preserve"` and `"moduleResolution": "bundler"`. `node` / `node10`
  is removed (TS5108); roblox-ts accepts `commonjs` only with it.
- **`rootDir`:** set it. Without it, TypeScript 7 lays the outputs out under the tsconfig's folder and refuses sources
  with another common folder (TS5011), which a `rootDirs` project meets.
- **Removed options:** delete `downlevelIteration` (TS5102) and any other option TypeScript 7 reports as removed.
- **`import * as X`:** a package that exports one value (`export = Foo`), such as a class or a function, is imported with
  `import Foo from "@rbxts/foo"`. TypeScript 7 calls or constructs no `import * as Foo` (TS2349, TS2351).
- **`exports`:** if the package.json of a package has this field, only the paths in it can be imported. TypeScript 5 with
  `"moduleResolution": "Node"` didn't look at it.
- **`@rbxts/compiler-types`:** nothing to change. TypeScript 7 needs iterables with three type parameters, which the
  published package doesn't have; rbxtsc adds them as it reads the package. Another TypeScript 7, such as an editor's,
  still reports loops over anything but an array.
- **Calls that return several values:** `Promise.promisify(() => store.GetAsync(key))` builds with roblox-ts 3.0.0, and is an
  error on its `master` and here ("This generic expects one value"), because `GetAsync` returns a `LuaTuple`. Write
  `store.GetAsync(key)[0]`. The same goes for `Promise.try`, for an `async` function that returns such a call, and for a
  function of your own that takes `() => T`.

rbxtsc prints errors in TypeScript 7's layout: pretty (colours, code frames, a summary) on a terminal, and plain
`file(line,col): error TSnnnn: message` lines when piped or with `NO_COLOR` (`FORCE_COLOR` overrides), as `tsc` does.
As in `tsc` 7.1, the tsconfig's `"pretty"` decides only the summary and the colour of the watch status lines:
`true` adds the summary to plain errors, `false` leaves it out of pretty ones.

The template's tsconfig, adapted (it builds with `@rbxts/services`, `@rbxts/t`, `@rbxts/react` and
`@rbxts/react-roblox` imported):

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
	}
}
```
