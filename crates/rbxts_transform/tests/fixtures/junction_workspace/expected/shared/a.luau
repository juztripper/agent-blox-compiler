-- Compiled from src/shared/a.ts
local TS = require(game:GetService("ReplicatedStorage"):WaitForChild("include"):WaitForChild("RuntimeLib"))
-- A bun / pnpm isolated workspace (tests/fixtures.rs, `junction_workspace`): `game` and its sibling `core` both link
-- `@rbxts/services` from the workspace's `node_modules/.store`. Imports go through game's
-- own link.
local Workspace = TS.import(script, game:GetService("ReplicatedStorage"), "include", "node_modules", "@rbxts", "services").Workspace
local core = TS.import(script, game:GetService("ReplicatedStorage"), "include", "node_modules", "@rbxts", "core").core
local x = core(Workspace)
return {
	x = x,
}
