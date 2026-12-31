-- Compiled from src/server/main.server.ts
local TS = require(game:GetService("ReplicatedStorage"):WaitForChild("include"):WaitForChild("RuntimeLib"))
local alpha = TS.import(script, game:GetService("ReplicatedStorage"), "shared", "variables").alpha
local objectParameter = TS.import(script, game:GetService("ReplicatedStorage"), "shared", "parameters").objectParameter
local swap = TS.import(script, game:GetService("ReplicatedStorage"), "shared", "assignments").swap
local strings = TS.import(script, game:GetService("ReplicatedStorage"), "shared", "iterables").strings
local _success, e = pcall(function()
	print(alpha, objectParameter({
		a = 1,
	}), swap(), strings())
end)
if not _success then
	print(e)
end
