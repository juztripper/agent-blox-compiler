-- Compiled from src/shared/shadowinit.ts
local TS = require(game:GetService("ReplicatedStorage"):WaitForChild("include"):WaitForChild("RuntimeLib"))
-- import_named in an instance field initializer, which roblox-ts moves into the constructor, where a constructor
-- parameter (a parameter property and a destructured one too) shadows the reused import's name: TypeScript resolves
-- the initializer's name to the import, but stock's reused name reads the parameter there. rbxts-rs imports it again
-- as `u_1`. A deliberate difference (a stock bug fixed): expected/ is rbxts-rs's output, not stock's
local u_1 = TS.import(script, game:GetService("ReplicatedStorage"), "shared", "impa").u
local P = setmetatable({}, {
	__tostring = function()
		return "P"
	end,
})
P.__index = P
function P.new(u)
	local self = setmetatable({}, P)
	self:constructor(u)
	return self
end
function P:constructor(u)
	self.x = u_1
	print(u)
end
local Q = setmetatable({}, {
	__tostring = function()
		return "Q"
	end,
})
Q.__index = Q
function Q.new(u)
	local self = setmetatable({}, Q)
	self:constructor(u)
	return self
end
function Q:constructor(u)
	self.u = u
	self.x = u_1
end
local R = setmetatable({}, {
	__tostring = function()
		return "R"
	end,
})
R.__index = R
function R.new(_param)
	local self = setmetatable({}, R)
	self:constructor(_param)
	return self
end
function R:constructor(_param)
	local u = _param.u
	function self.x()
		return u_1
	end
	print(u)
end
return {
	P = P,
	Q = Q,
	R = R,
}
