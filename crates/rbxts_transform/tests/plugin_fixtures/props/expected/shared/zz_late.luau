-- Compiled from src/shared/zz_late.ts
local TS = require(game:GetService("ReplicatedStorage"):WaitForChild("include"):WaitForChild("RuntimeLib"))
local Base = TS.import(script, game:GetService("ReplicatedStorage"), "shared", "decls").Base
local Mid = setmetatable({}, {
	__tostring = function()
		return "Mid"
	end,
	__index = Base,
})
Mid.__index = Mid
function Mid.new(...)
	local self = setmetatable({
		b2 = nil,
		b1 = nil,
		m = nil,
	}, Mid)
	self:constructor(...)
	return self
end
function Mid:constructor(...)
	Base.constructor(self, ...)
	self.m = 1
	self.b1 = 3
end
return {
	Mid = Mid,
}
