-- Compiled from src/shared/privateFunctionsDerived.ts
local TS = require(game:GetService("ReplicatedStorage"):WaitForChild("include"):WaitForChild("RuntimeLib"))
local _privateFunctionsBase = TS.import(script, game:GetService("ReplicatedStorage"), "shared", "privateFunctionsBase")
local Base = _privateFunctionsBase.Base
local Hidden = _privateFunctionsBase.Hidden
local Renamed = Hidden
local Derived = setmetatable({}, {
	__tostring = function()
		return "Derived"
	end,
	__index = Renamed,
})
Derived.__index = Derived
function Derived.new(...)
	local self = setmetatable({}, Derived)
	self:constructor(...)
	return self
end
function Derived:constructor(...)
	Renamed.constructor(self, ...)
end
function Derived:step(value)
	return value + 100
end
local function run()
	return { Base.new():run(), Derived.new():run() }
end
return {
	run = run,
}
