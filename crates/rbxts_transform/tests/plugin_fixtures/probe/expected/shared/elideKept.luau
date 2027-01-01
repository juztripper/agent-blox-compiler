-- Compiled from src/shared/elideKept.ts
local TS = require(game:GetService("ReplicatedStorage"):WaitForChild("include"):WaitForChild("RuntimeLib"))
local probeElide = TS.import(script, game:GetService("ReplicatedStorage"), "shared", "macros").probeElide
local y = "probeElide"
local f = probeElide
return {
	y = y,
	f = f,
}
