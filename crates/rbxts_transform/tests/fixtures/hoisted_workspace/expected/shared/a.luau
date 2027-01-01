-- Compiled from src/shared/a.ts
local TS = require(game:GetService("ReplicatedStorage"):WaitForChild("include"):WaitForChild("RuntimeLib"))
-- A workspace that keeps its packages at the root (tests/fixtures.rs, `hoisted_workspace`), as bun and npm install
-- them. The game's typeRoots and Rojo project name the root's `node_modules`.
local Workspace = TS.import(script, game:GetService("ReplicatedStorage"), "include", "node_modules", "@rbxts", "services").Workspace
local core = TS.import(script, game:GetService("ReplicatedStorage"), "include", "node_modules", "@rbxts", "core").core
local function find()
	return Workspace:FindFirstChild("a")
end
local x = core(Workspace)
local name = tostring((find()))
return {
	x = x,
	name = name,
}
