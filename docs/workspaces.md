# Workspaces

Bun and npm install the packages of a workspace into the `node_modules` at its root. roblox-ts only takes packages from
the project's own `node_modules`. This compiler also takes them from every one that `typeRoots` names. So for a game in
`apps/game`, name the root's in two files.

`tsconfig.json`:

```jsonc
"typeRoots": ["../../node_modules/@rbxts"]
```

`default.project.json`:

```jsonc
"node_modules": {
	"$className": "Folder",
	"@rbxts": { "$path": "../../node_modules/@rbxts" }
}
```

List every scope that you import from in both, such as a scope for the workspace's own packages.

With pnpm this works for packages that are hoisted to the root (`publicHoistPattern`). An install with a `node_modules`
in each project (pnpm's default, Bun's `linker = "isolated"`) works as it does in roblox-ts.
