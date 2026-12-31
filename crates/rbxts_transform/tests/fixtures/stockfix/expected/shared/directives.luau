--!native
-- Compiled with roblox-ts v3.0.0
local TS = require(game:GetService("ReplicatedStorage"):WaitForChild("include"):WaitForChild("RuntimeLib"))
-- Licence of the game.
-- Luau ignores a directive below the first code, and roblox-ts puts `local TS` above all of these but a leading one.
local React = TS.import(script, game:GetService("ReplicatedStorage"), "shared", "react")
--!optimize 2
--!nolint LocalShadow
local element = React.createElement("frame", {
	A = 0,
})
--!strict
return {
	element = element,
}
