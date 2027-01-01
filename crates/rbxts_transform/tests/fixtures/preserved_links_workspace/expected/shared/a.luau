-- Compiled from src/shared/a.ts
local TS = require(game:GetService("ReplicatedStorage"):WaitForChild("include"):WaitForChild("RuntimeLib"))
-- A workspace built with `preserveSymlinks` (tests/fixtures.rs, `preserved_links_workspace`). `core` links the same
-- `@rbxts/services` in its own `node_modules`, and TypeScript meets that link first and keeps to it.
local core = TS.import(script, game:GetService("ReplicatedStorage"), "include", "node_modules", "@rbxts", "core").core
local Workspace = TS.import(script, game:GetService("ReplicatedStorage"), "include", "node_modules", "@rbxts", "services").Workspace
local x = core(Workspace)
return {
	x = x,
}
