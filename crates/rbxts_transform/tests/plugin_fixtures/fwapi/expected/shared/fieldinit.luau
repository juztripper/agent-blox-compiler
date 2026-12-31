-- Compiled from src/shared/fieldinit.ts
local TS = require(game:GetService("ReplicatedStorage"):WaitForChild("include"):WaitForChild("RuntimeLib"))
-- import_named in field initializers where no constructor parameter shadows the reused import's name: reused, as
-- Flamework's TS transformer does (a local of the constructor's body comes after the initializers roblox-ts moves
-- into the constructor, and a static initializer stays outside it)
local u = TS.import(script, game:GetService("ReplicatedStorage"), "shared", "impa").u
local S = setmetatable({}, {
	__tostring = function()
		return "S"
	end,
})
S.__index = S
function S.new(v)
	local self = setmetatable({}, S)
	self:constructor(v)
	return self
end
function S:constructor(v)
	self.x = u
	local u = v
	print(u)
end
local T = setmetatable({}, {
	__tostring = function()
		return "T"
	end,
})
T.__index = T
function T.new()
	local self = setmetatable({}, T)
	self:constructor()
	return self
end
function T:constructor()
	self.y = u
end
local U = setmetatable({}, {
	__tostring = function()
		return "U"
	end,
})
U.__index = U
function U.new(u)
	local self = setmetatable({}, U)
	self:constructor(u)
	return self
end
function U:constructor(u)
	print(u)
end
U.z = u
return {
	S = S,
	T = T,
	U = U,
}
