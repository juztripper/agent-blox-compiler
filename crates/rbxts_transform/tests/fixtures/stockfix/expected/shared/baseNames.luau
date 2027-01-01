-- Compiled from src/shared/baseNames.ts
local TS = require(game:GetService("ReplicatedStorage"):WaitForChild("include"):WaitForChild("RuntimeLib"))
-- `super` is the base class by its own name, unless that name means something else in the class or can change.
local Other = TS.import(script, game:GetService("ReplicatedStorage"), "shared", "baseNamesOther").Other
local others = TS.import(script, game:GetService("ReplicatedStorage"), "shared", "baseNamesOther")
local Animal = setmetatable({}, {
	__tostring = function()
		return "Animal"
	end,
})
Animal.__index = Animal
function Animal.new(name)
	if name == nil then
		name = "animal"
	end
	return setmetatable({
		name = name,
	}, Animal)
end
function Animal:constructor(name)
	if name == nil then
		name = "animal"
	end
	self.name = name
end
function Animal:describe()
	return `the {self.name}`
end
function Animal:made()
	return "made"
end
local Dog = setmetatable({}, {
	__tostring = function()
		return "Dog"
	end,
	__index = Animal,
})
Dog.__index = Dog
function Dog.new(...)
	local self = setmetatable({}, Dog)
	self:constructor(...)
	return self
end
function Dog:constructor(...)
	Animal.constructor(self, ...)
end
function Dog:describe()
	local _exp = { 1 }
	-- ▼ ReadonlyArray.map ▼
	local _newValue = table.create(#_exp)
	for _k, _v in _exp do
		_newValue[_k] = `{Animal.describe(self)}!`
	end
	-- ▲ ReadonlyArray.map ▲
	return _newValue[1]
end
function Dog:made()
	return `{Animal.made(self)} dog`
end
local function named()
	local Imported = setmetatable({}, {
		__tostring = function()
			return "Imported"
		end,
		__index = Other,
	})
	Imported.__index = Imported
	function Imported.new(...)
		local self = setmetatable({}, Imported)
		self:constructor(...)
		return self
	end
	function Imported:constructor(...)
		Other.constructor(self, ...)
	end
	function Imported:value()
		return Other.value(self) + 1
	end
	local Constant = Dog
	local OfConstant = setmetatable({}, {
		__tostring = function()
			return "OfConstant"
		end,
		__index = Constant,
	})
	OfConstant.__index = OfConstant
	function OfConstant.new(...)
		local self = setmetatable({}, OfConstant)
		self:constructor(...)
		return self
	end
	function OfConstant:constructor(...)
		Constant.constructor(self, ...)
	end
	function OfConstant:describe()
		return `{Constant.describe(self)}?`
	end
	return { Dog.new("dog"):describe(), Dog:made(), Imported.new():value(), OfConstant.new("c"):describe() }
end
local function nested()
	local Outer = setmetatable({}, {
		__tostring = function()
			return "Outer"
		end,
		__index = Animal,
	})
	Outer.__index = Outer
	function Outer.new(...)
		local self = setmetatable({}, Outer)
		self:constructor(...)
		return self
	end
	function Outer:constructor(...)
		Animal.constructor(self, ...)
	end
	function Outer:describe()
		local Inner = setmetatable({}, {
			__tostring = function()
				return "Inner"
			end,
			__index = Other,
		})
		Inner.__index = Inner
		function Inner.new(...)
			local self = setmetatable({}, Inner)
			self:constructor(...)
			return self
		end
		function Inner:constructor(...)
			Other.constructor(self, ...)
			self.own = Other.value(self)
		end
		function Inner:value()
			return Other.value(self) * 2
		end
		return `{Animal.describe(self)} {Inner.new():value()} {Inner.new().own}`
	end
	return Outer.new("outer"):describe()
end
local function computed()
	local Keys = setmetatable({}, {
		__tostring = function()
			return "Keys"
		end,
		__index = Animal,
	})
	Keys.__index = Keys
	function Keys.new(...)
		local self = setmetatable({}, Keys)
		self:constructor(...)
		return self
	end
	function Keys:constructor(...)
		Animal.constructor(self, ...)
	end
	function Keys:count()
		local counts = {
			[Animal.describe(self)] = 1,
		}
		return counts["the keys"]
	end
	local Makes = setmetatable({}, {
		__tostring = function()
			return "Makes"
		end,
		__index = Animal,
	})
	Makes.__index = Makes
	function Makes.new(...)
		local self = setmetatable({}, Makes)
		self:constructor(...)
		return self
	end
	function Makes:constructor(...)
		Animal.constructor(self, ...)
	end
	function Makes:base()
		return Other
	end
	local MakesMore = setmetatable({}, {
		__tostring = function()
			return "MakesMore"
		end,
		__index = Makes,
	})
	MakesMore.__index = MakesMore
	function MakesMore.new(...)
		local self = setmetatable({}, MakesMore)
		self:constructor(...)
		return self
	end
	function MakesMore:constructor(...)
		Makes.constructor(self, ...)
	end
	function MakesMore:value()
		local FromBase
		do
			local super = Makes.base(self)
			FromBase = setmetatable({}, {
				__tostring = function()
					return "FromBase"
				end,
				__index = super,
			})
			FromBase.__index = FromBase
			function FromBase.new(...)
				local self = setmetatable({}, FromBase)
				self:constructor(...)
				return self
			end
			function FromBase:constructor(...)
				super.constructor(self, ...)
			end
			function FromBase:value()
				return super.value(self) + 1
			end
		end
		return FromBase.new():value()
	end
	return { Keys.new("keys"):count(), MakesMore.new("more"):value() }
end
-- these have a `local super`
local function hidden()
	local Parameter
	do
		local super = Animal
		Parameter = setmetatable({}, {
			__tostring = function()
				return "Parameter"
			end,
			__index = super,
		})
		Parameter.__index = Parameter
		function Parameter.new(Animal)
			local self = setmetatable({}, Parameter)
			self:constructor(Animal)
			return self
		end
		function Parameter:constructor(Animal)
			super.constructor(self, Animal)
		end
	end
	local Local
	do
		local super = Animal
		Local = setmetatable({}, {
			__tostring = function()
				return "Local"
			end,
			__index = super,
		})
		Local.__index = Local
		function Local.new(...)
			local self = setmetatable({}, Local)
			self:constructor(...)
			return self
		end
		function Local:constructor(...)
			super.constructor(self, ...)
		end
		function Local:describe()
			local Animal = "local "
			return Animal .. super.describe(self)
		end
	end
	return { Parameter.new("parameter"):describe(), Local.new("animal"):describe() }
end
local function changing()
	local First = setmetatable({}, {
		__tostring = function()
			return "First"
		end,
	})
	First.__index = First
	function First.new()
		return setmetatable({}, First)
	end
	function First:constructor()
	end
	function First:value()
		return 1
	end
	local Second = setmetatable({}, {
		__tostring = function()
			return "Second"
		end,
	})
	Second.__index = Second
	function Second.new()
		return setmetatable({}, Second)
	end
	function Second:constructor()
	end
	function Second:value()
		return 2
	end
	local Base = First
	local Changing
	do
		local super = Base
		Changing = setmetatable({}, {
			__tostring = function()
				return "Changing"
			end,
			__index = super,
		})
		Changing.__index = Changing
		function Changing.new(...)
			local self = setmetatable({}, Changing)
			self:constructor(...)
			return self
		end
		function Changing:constructor(...)
			super.constructor(self, ...)
		end
		function Changing:value()
			return super.value(self) * 10
		end
	end
	Base = Second
	local Member
	do
		local super = others.Other
		Member = setmetatable({}, {
			__tostring = function()
				return "Member"
			end,
			__index = super,
		})
		Member.__index = Member
		function Member.new(...)
			local self = setmetatable({}, Member)
			self:constructor(...)
			return self
		end
		function Member:constructor(...)
			super.constructor(self, ...)
		end
		function Member:value()
			return super.value(self) * 10
		end
	end
	return { Changing.new():value(), Base.new():value(), Member.new():value() }
end
return {
	named = named,
	nested = nested,
	computed = computed,
	hidden = hidden,
	changing = changing,
}
