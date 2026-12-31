-- Compiled from src/shared/members.ts
local TS = require(game:GetService("ReplicatedStorage"):WaitForChild("include"):WaitForChild("RuntimeLib"))
-- unusual members: reserved and non-identifier names, generators, declare fields, index signatures, rest parameters
local dynamicKey = "dynamic"
local Members = setmetatable({}, {
	__tostring = function()
		return "Members"
	end,
})
Members.__index = Members
function Members.new(first, ...)
	local self = setmetatable({}, Members)
	self:constructor(first, ...)
	return self
end
function Members:constructor(first, ...)
	if first == nil then
		first = 1
	end
	local rest = { ... }
	self[dynamicKey] = 1
	self["with space"] = 2
	self[3] = "three"
	print(first, rest)
end
Members["end"] = function(self)
	return "end"
end
Members["not an identifier"] = function(self)
	return 1
end
function Members:generator()
	return TS.makeGenerator(function(_yield)
		return 1
	end)
end
function Members:staticAsync()
	return 1
end
Members.staticAsync = TS.async(Members.staticAsync)
function Members:staticGenerator()
	return TS.makeGenerator(function(_yield)
		return 2
	end)
end
function Members.withThisVoid()
	return 3
end
Members["async computed"] = TS.async(function(self)
	return 1
end)
Members[dynamicKey] = 4
function Members.staticArrow()
	return Members
end
function Members.staticFunction()
	return 1
end
local OverloadedConstructor = setmetatable({}, {
	__tostring = function()
		return "OverloadedConstructor"
	end,
})
OverloadedConstructor.__index = OverloadedConstructor
function OverloadedConstructor.new(a)
	local self = setmetatable({}, OverloadedConstructor)
	self:constructor(a)
	return self
end
function OverloadedConstructor:constructor(a)
	print(a)
end
local function makeLocal()
	local InFunction = setmetatable({}, {
		__tostring = function()
			return "InFunction"
		end,
	})
	InFunction.__index = InFunction
	function InFunction.new()
		local self = setmetatable({}, InFunction)
		self:constructor()
		return self
	end
	function InFunction:constructor()
	end
	InFunction.x = 1
	do
		local InBlock
		do
			local super = InFunction
			InBlock = setmetatable({}, {
				__tostring = function()
					return "InBlock"
				end,
				__index = super,
			})
			InBlock.__index = InBlock
			function InBlock.new(...)
				local self = setmetatable({}, InBlock)
				self:constructor(...)
				return self
			end
			function InBlock:constructor(...)
				super.constructor(self, ...)
				self.y = InFunction.x
			end
		end
		return InBlock
	end
end
local function useMembers()
	print(Members, OverloadedConstructor)
end
return {
	makeLocal = makeLocal,
	useMembers = useMembers,
}
