--!native
--!optimize 2
-- Compiled from src/shared/directives.ts
local TS = require(game:GetService("ReplicatedStorage"):WaitForChild("include"):WaitForChild("RuntimeLib"))
-- Licence of the game.
-- Luau ignores a directive below the first code, and roblox-ts puts `local TS` above all of these but a leading one.
local React = TS.import(script, game:GetService("ReplicatedStorage"), "shared", "react")
local element = React.createElement("frame", {
	A = 0,
})
return {
	element = element,
}
