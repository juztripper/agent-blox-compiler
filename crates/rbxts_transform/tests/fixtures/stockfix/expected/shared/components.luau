-- Compiled with roblox-ts v3.0.0
local TS = require(game:GetService("ReplicatedStorage"):WaitForChild("include"):WaitForChild("RuntimeLib"))
local exports = {}
-- Components that change while an element's children are made (`jsxComponentOrder`).
local React = TS.import(script, game:GetService("ReplicatedStorage"), "shared", "react")
local A = function()
	return React.createElement("a")
end
local function B(props)
	return React.createElement("b")
end
local registry = {
	Button = A,
}
exports.Current = A
local function swap()
	registry.Button = B
	exports.Current = B
end
local function reset()
	registry.Button = A
	exports.Current = A
end
local Shapes
do
	Shapes = setmetatable({}, {
		__tostring = function()
			return "Shapes"
		end,
	})
	Shapes.__index = Shapes
	function Shapes.new(...)
		local self = setmetatable({}, Shapes)
		return self:constructor(...) or self
	end
	function Shapes:constructor()
	end
	Shapes.Fixed = A
	Shapes.Changing = A
end
exports.B = B
exports.swap = swap
exports.reset = reset
exports.A = A
exports.registry = registry
exports.Shapes = Shapes
return exports
