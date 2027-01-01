-- Compiled with roblox-ts v3.0.0
local TS = require(game:GetService("ReplicatedStorage"):WaitForChild("include"):WaitForChild("RuntimeLib"))
-- A constructor that only sets fields gives their values to the table that `new` makes. Any other one is written into `new`
-- where nothing else can call it. A constructor is only there for those that can: subclasses, which another file can have
-- too.
local Signal = TS.import(script, game:GetService("ReplicatedStorage"), "shared", "plainInstancesOther").Signal
-- Waits between two uses of a skill.
local Cooldowns = setmetatable({}, {
	__tostring = function()
		return "Cooldowns"
	end,
})
Cooldowns.__index = Cooldowns
-- Starts with every skill ready.
function Cooldowns.new(durations, factor)
	if factor == nil then
		factor = 1
	end
	-- nothing to start here
	return setmetatable({
		durations = durations,
		factor = factor,
		-- When each skill is ready, by its name.
		readyAt = {},
		-- how many were used
		used = 0,
	}, Cooldowns)
end
function Cooldowns:use(name, now)
	if (self.readyAt[name] or 0) > now then
		return false
	end
	self.readyAt[name] = now + self.durations[name] * self.factor
	self.used += 1
	self.last = name
	return true
end
local function cooldowns()
	local cooldowns = Cooldowns.new({
		dash = 5,
	}, 2)
	return { cooldowns:use("dash", 0), cooldowns:use("dash", 9), cooldowns:use("dash", 10), cooldowns.used, cooldowns.factor }
end
local Empty = setmetatable({}, {
	__tostring = function()
		return "Empty"
	end,
})
Empty.__index = Empty
function Empty.new()
	return setmetatable({}, Empty)
end
function Empty:value()
	return 1
end
local function empty()
	return Empty.new():value()
end
local made = 0
local function nextId()
	made += 1
	return made
end
-- the values are made in the order in which they are written
local Ordered = setmetatable({}, {
	__tostring = function()
		return "Ordered"
	end,
})
Ordered.__index = Ordered
function Ordered.new(name)
	return setmetatable({
		name = name,
		first = nextId(),
		second = nextId(),
		third = nextId(),
	}, Ordered)
end
local function ordered()
	made = 0
	local _binding = Ordered.new("a")
	local first = _binding.first
	local second = _binding.second
	local third = _binding.third
	local name = _binding.name
	return { first, second, third, name }
end
-- `new Tree` in the values of `Tree`
local Tree = setmetatable({}, {
	__tostring = function()
		return "Tree"
	end,
})
Tree.__index = Tree
function Tree.new(depth)
	return setmetatable({
		depth = depth,
		left = if depth > 0 then Tree.new(depth - 1) else nil,
		right = if depth > 1 then Tree.new(depth - 2) else nil,
	}, Tree)
end
function Tree:size()
	local _left = self.left
	local _exp = 1 + (_left and _left:size() or 0)
	local _right = self.right
	return _exp + (_right and _right:size() or 0)
end
local function tree()
	return Tree.new(4):size()
end
-- The constructor stays where something can call it.
local Base = setmetatable({}, {
	__tostring = function()
		return "Base"
	end,
})
Base.__index = Base
function Base.new(size)
	return setmetatable({
		size = size,
		list = { 1 },
	}, Base)
end
function Base:constructor(size)
	self.size = size
	self.list = { 1 }
end
local Derived
do
	local super = Base
	Derived = setmetatable({}, {
		__tostring = function()
			return "Derived"
		end,
		__index = super,
	})
	Derived.__index = Derived
	function Derived.new(...)
		local self = setmetatable({
			size = nil,
			list = nil,
			own = nil,
		}, Derived)
		self:constructor(...)
		return self
	end
	function Derived:constructor(...)
		super.constructor(self, ...)
		self.own = self.size + #self.list
	end
end
local Passed = setmetatable({}, {
	__tostring = function()
		return "Passed"
	end,
})
Passed.__index = Passed
function Passed.new(size)
	return setmetatable({
		size = size,
	}, Passed)
end
function Passed:constructor(size)
	self.size = size
end
function Passed:itself()
	return self
end
local DerivedFromValue
do
	local super = Passed:itself()
	DerivedFromValue = setmetatable({}, {
		__tostring = function()
			return "DerivedFromValue"
		end,
		__index = super,
	})
	DerivedFromValue.__index = DerivedFromValue
	function DerivedFromValue.new(...)
		local self = setmetatable({}, DerivedFromValue)
		self:constructor(...)
		return self
	end
	function DerivedFromValue:constructor(...)
		super.constructor(self, ...)
	end
end
local function subclasses()
	local Loud
	do
		local super = Signal
		Loud = setmetatable({}, {
			__tostring = function()
				return "Loud"
			end,
			__index = super,
		})
		Loud.__index = Loud
		function Loud.new()
			local self = setmetatable({}, Loud)
			self:constructor()
			return self
		end
		function Loud:constructor()
			super.constructor(self, "loud")
		end
	end
	return { Derived.new(2).own, Base.new(3).size, DerivedFromValue.new(4).size, Loud.new().name, Signal.new("quiet").name }
end
-- These need the instance, or do something else than to set fields once, so their constructors are written into `new`.
local ReadsItself = setmetatable({}, {
	__tostring = function()
		return "ReadsItself"
	end,
})
ReadsItself.__index = ReadsItself
function ReadsItself.new()
	local self = setmetatable({
		width = nil,
		area = nil,
		getWidth = nil,
	}, ReadsItself)
	self.width = 2
	self.area = self.width * 2
	function self.getWidth()
		return self.width
	end
	return self
end
local WritesParameter = setmetatable({}, {
	__tostring = function()
		return "WritesParameter"
	end,
})
WritesParameter.__index = WritesParameter
function WritesParameter.new(value)
	local self = setmetatable({}, WritesParameter)
	value *= 2
	self.twice = value
	return self
end
local SetsTwice = setmetatable({}, {
	__tostring = function()
		return "SetsTwice"
	end,
})
SetsTwice.__index = SetsTwice
function SetsTwice.new(health)
	local self = setmetatable({}, SetsTwice)
	self.health = health
	self.health = math.max(health, 0)
	return self
end
local Registers = setmetatable({}, {
	__tostring = function()
		return "Registers"
	end,
})
Registers.__index = Registers
function Registers.new()
	local self = setmetatable({}, Registers)
	self.id = 1
	table.insert(Registers.all, self)
	return self
end
Registers.all = {}
local Named = setmetatable({}, {
	__tostring = function()
		return "Named"
	end,
})
Named.__index = Named
function Named.new(_Named)
	local self = setmetatable({}, Named)
	self:constructor(_Named)
	return self
end
function Named:constructor(Named)
	self.Named = Named
	self.other = 1
end
local function others()
	local reads = ReadsItself.new()
	reads.width = 5
	return { reads.area, reads.getWidth(), WritesParameter.new(4).twice, SetsTwice.new(-1).health, Registers.new().id + #Registers.all, Named.new("name").Named }
end
-- These stay as they are, because they return or count the functions around them.
local Returns = setmetatable({}, {
	__tostring = function()
		return "Returns"
	end,
})
Returns.__index = Returns
function Returns.new(reuse, early)
	local self = setmetatable({}, Returns)
	return self:constructor(reuse, early) or self
end
function Returns:constructor(reuse, early)
	if early == nil then
		early = false
	end
	self.value = 1
	if reuse and Returns.last then
		return Returns.last
	end
	if early then
		return nil
	end
	self.value = 2
	Returns.last = self
end
local Refuses = setmetatable({}, {
	__tostring = function()
		return "Refuses"
	end,
})
Refuses.__index = Refuses
function Refuses.new(value)
	local self = setmetatable({}, Refuses)
	self:constructor(value)
	return self
end
function Refuses:constructor(value)
	self.value = 1
	if value < 0 then
		error("negative", 3)
	end
	self.value = value
end
local function kept()
	local first = Returns.new(false)
	return { first.value, Returns.new(true) == first, Returns.new(false, true).value, (pcall(function()
		return Refuses.new(-1)
	end)) }
end
return {
	cooldowns = cooldowns,
	empty = empty,
	ordered = ordered,
	tree = tree,
	subclasses = subclasses,
	others = others,
	kept = kept,
}
