-- Compiled from src/index.ts
local TS = require(game:GetService("ReplicatedStorage"):WaitForChild("include"):WaitForChild("RuntimeLib"))
local _src = TS.import(script, game:GetService("ReplicatedStorage"), "common")
local bump = _src.bump
local function right()
	bump()
	return _src.count
end
return {
	right = right,
}
