-- Compiled from src/shared/classInstances.ts
-- `new` takes the parameters of the constructor, and makes the instance with room for the fields that the constructors
-- set. `or self` is only there for a constructor that returns a value.
local Animal = setmetatable({}, {
	__tostring = function()
		return "Animal"
	end,
})
Animal.__index = Animal
function Animal.new(name, legs, ...)
	local self = setmetatable({
		name = nil,
		tags = nil,
		alive = nil,
		owner = nil,
	}, Animal)
	self:constructor(name, legs, ...)
	return self
end
function Animal:constructor(name, legs, ...)
	if legs == nil then
		legs = 4
	end
	local tags = { ... }
	self.name = name
	self.tags = {}
	self.alive = true
	if legs > 4 then
		self.owner = "nobody"
	end
	for _, tag in tags do
		table.insert(self.tags, tag)
	end
end
function Animal:describe()
	return `{self.name} {table.concat(self.tags, "+")} {self.owner}`
end
local Dog
do
	local super = Animal
	Dog = setmetatable({}, {
		__tostring = function()
			return "Dog"
		end,
		__index = super,
	})
	Dog.__index = Dog
	function Dog.new(...)
		local self = setmetatable({
			name = nil,
			tags = nil,
			alive = nil,
			owner = nil,
			tricks = nil,
		}, Dog)
		self:constructor(...)
		return self
	end
	function Dog:constructor(...)
		super.constructor(self, ...)
		self.tricks = 0
	end
end
local Puppy
do
	local super = Dog
	Puppy = setmetatable({}, {
		__tostring = function()
			return "Puppy"
		end,
		__index = super,
	})
	Puppy.__index = Puppy
	function Puppy.new(name)
		local self = setmetatable({
			name = nil,
			tags = nil,
			alive = nil,
			owner = nil,
			tricks = nil,
			age = nil,
		}, Puppy)
		self:constructor(name)
		return self
	end
	function Puppy:constructor(name)
		super.constructor(self, name, 6, "small", "loud")
		self.age = #self.tags
	end
end
local function instances()
	local puppy = Puppy.new("Rex")
	return { Animal.new("Cat", nil, "soft"):describe(), Dog.new("Dog"):describe(), puppy:describe(), puppy.age, puppy.tricks }
end
-- a field that no constructor has set is not there
local function fields()
	local keys = {}
	for key in pairs(Dog.new("Dog")) do
		table.insert(keys, key)
	end
	table.sort(keys)
	return keys
end
local Shared = setmetatable({}, {
	__tostring = function()
		return "Shared"
	end,
})
Shared.__index = Shared
function Shared.new(id, reuse)
	local self = setmetatable({}, Shared)
	return self:constructor(id, reuse) or self
end
function Shared:constructor(id, reuse)
	self.id = 0
	if reuse and Shared.first then
		return Shared.first
	end
	Shared.made += 1
	self.id = id
	if Shared.first == nil then
		Shared.first = self
	end
end
Shared.made = 0
local Early = setmetatable({}, {
	__tostring = function()
		return "Early"
	end,
})
Early.__index = Early
function Early.new(stop)
	local self = setmetatable({}, Early)
	self:constructor(stop)
	return self
end
function Early:constructor(stop)
	self.value = 1
	if stop then
		return nil
	end
	self.value = 2
end
local function returned()
	return { Shared.new(1, false).id, Shared.new(2, false).id, Shared.new(3, true).id, Shared.made, Early.new(true).value, Early.new(false).value }
end
-- a parameter with the name of the class, and patterns
local Point = setmetatable({}, {
	__tostring = function()
		return "Point"
	end,
})
Point.__index = Point
function Point.new(_Point, _param, _param_1)
	local self = setmetatable({}, Point)
	self:constructor(_Point, _param, _param_1)
	return self
end
function Point:constructor(Point, _param, _param_1)
	local x = _param.x
	local y = _param.y
	local z = _param_1[1]
	self.sum = Point + x + y + z
end
local function parameters()
	return Point.new(1, {
		x = 2,
		y = 3,
	}, { 4 }).sum
end
-- the block around a class stays where it needs locals of its own
local settings = {}
local Counter
do
	Counter = setmetatable({}, {
		__tostring = function()
			return "Counter"
		end,
	})
	Counter.__index = Counter
	function Counter.new()
		local self = setmetatable({}, Counter)
		self:constructor()
		return self
	end
	function Counter:constructor()
		self.count = Counter.start
	end
	local _value = settings.start
	if _value == nil then
		_value = 5
		settings.start = _value
	end
	Counter.start = _value
	do
		Counter.start += 1
	end
end
local _class = setmetatable({}, {
	__tostring = function()
		return "Anonymous"
	end,
})
_class.__index = _class
function _class.new()
	local self = setmetatable({}, _class)
	self:constructor()
	return self
end
function _class:constructor()
	self.value = 3
end
local Anonymous = _class
local function scoped()
	return { Counter.new().count, Anonymous.new().value }
end
return {
	instances = instances,
	fields = fields,
	returned = returned,
	parameters = parameters,
	scoped = scoped,
}
