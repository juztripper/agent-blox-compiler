-- Compiled from src/shared/newConstructor.ts
-- `new` evaluates its constructor before the arguments. roblox-ts read `C` after the arguments' prerequisites ran,
-- so `new C((C = B, "arg"))` constructed a `B`.
local A = setmetatable({}, {
	__tostring = function()
		return "A"
	end,
})
A.__index = A
function A.new(tag)
	local self = setmetatable({}, A)
	self:constructor(tag)
	return self
end
function A:constructor(tag)
	self.tag = tag
	self.name = "A"
end
local B = setmetatable({}, {
	__tostring = function()
		return "B"
	end,
})
B.__index = B
function B.new(tag)
	local self = setmetatable({}, B)
	self:constructor(tag)
	return self
end
function B:constructor(tag)
	self.tag = tag
	self.name = "B"
end
local function reassigned()
	local C = A
	local _exp = C
	C = B
	local made = _exp.new("arg")
	return { made.name, made.tag, C.new("again").name }
end
-- nothing in the arguments changes the constructor: no capture
local function plain(tag)
	return A.new(tag).tag
end
return {
	reassigned = reassigned,
	plain = plain,
}
