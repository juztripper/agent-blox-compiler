-- Compiled with roblox-ts v3.0.0
local TS = require(game:GetService("ReplicatedStorage"):WaitForChild("include"):WaitForChild("RuntimeLib"))
-- A private method that doesn't use `this` is a `local function` in front of the methods of its class, which Luau can
-- inline. It stays a method where something else than a call names it.
local _privateFunctionsOther = TS.import(script, game:GetService("ReplicatedStorage"), "shared", "privateFunctionsOther")
local keyOfOther = _privateFunctionsOther.keyOfOther
local Other = _privateFunctionsOther.Other
local Grid = setmetatable({}, {
	__tostring = function()
		return "Grid"
	end,
})
Grid.__index = Grid
local function row(z)
	return z * Grid.WIDTH
end
-- Where a cell is in the map.
local function keyOf(x, z)
	return row(z) + x
end
function Grid.new()
	local self = setmetatable({}, Grid)
	self:constructor()
	return self
end
function Grid:constructor()
	self.cells = {}
end
function Grid:set(x, z, value)
	self.cells[keyOf(x, z)] = value
	return self
end
function Grid:get(x, z)
	return self.cells[keyOf(x, z)]
end
Grid.WIDTH = 100
local function grid()
	local grid = Grid.new():set(1, 2, "a"):set(2, 1, "b")
	return { grid:get(1, 2), grid:get(2, 1), grid:get(2, 2) == nil }
end
local function kinds()
	local Kinds = setmetatable({}, {
		__tostring = function()
			return "Kinds"
		end,
	})
	Kinds.__index = Kinds
	local function divide(n, by)
		return n / by
	end
	local function pick(items, index)
		if index == nil then
			index = 0
		end
		return items[index + 1]
	end
	local function count(...)
		local texts = { ... }
		return #texts
	end
	local function factorial(n)
		return if n < 2 then 1 else n * factorial(n - 1)
	end
	function Kinds.new(items)
		local self = setmetatable({}, Kinds)
		self:constructor(items)
		return self
	end
	function Kinds:constructor(items)
		self.items = items
		self.first = pick({ 1, 2 }, 1)
	end
	function Kinds:half(n)
		return divide(n, 2) + divide(n, 4)
	end
	function Kinds:all()
		local _exp = { "a", "b" }
		-- ▼ ReadonlyArray.map ▼
		local counts = table.create(#_exp)
		for _k, text in _exp do
			counts[_k] = count(text)
		end
		-- ▲ ReadonlyArray.map ▲
		return { pick(self.items), self.first, #counts, count("a", "b"), factorial(4) }
	end
	Kinds.quarter = divide(1, 4)
	local _array = { Kinds:half(4), Kinds.quarter }
	local _list = Kinds.new({ "x" }):all()
	table.move(_list, 1, #_list, 3, _array)
	return _array
end
local function outside()
	return "outside"
end
local function names()
	local Names = setmetatable({}, {
		__tostring = function()
			return "Names"
		end,
	})
	Names.__index = Names
	local function _outside()
		return outside() .. "!"
	end
	local function _double(n)
		return n * 2
	end
	local function print(text)
		return `<{text}>`
	end
	function Names.new()
		local self = setmetatable({}, Names)
		self:constructor()
		return self
	end
	function Names:constructor()
	end
	function Names:run()
		local double = _double(1)
		local again = _double(double)
		return { double, again, _outside(), print("a") }
	end
	local Same = setmetatable({}, {
		__tostring = function()
			return "Same"
		end,
	})
	Same.__index = Same
	local function _double_1(n)
		return n * 20
	end
	function Same.new()
		local self = setmetatable({}, Same)
		self:constructor()
		return self
	end
	function Same:constructor()
	end
	function Same:run()
		return _double_1(1)
	end
	local _list = Names.new():run()
	local _length = #_list
	local _array = table.move(_list, 1, _length, 1, table.create(_length + 1))
	_array[_length + 1] = Same.new():run()
	return _array
end
-- each of these stays a method
local function readByName()
	local ReadByName = setmetatable({}, {
		__tostring = function()
			return "ReadByName"
		end,
	})
	ReadByName.__index = ReadByName
	function ReadByName.new()
		local self = setmetatable({}, ReadByName)
		self:constructor()
		return self
	end
	function ReadByName:constructor()
	end
	function ReadByName:inBrackets(n)
		return n + 1
	end
	function ReadByName:byKey()
		return "key"
	end
	function ReadByName:run()
		return tostring(self:inBrackets(1)) .. self:byKey()
	end
	local key = "byKey"
	local _exp = ReadByName.new():run()
	local _self = ReadByName.new()
	local _exp_1 = _self.inBrackets(_self, 2)
	local _self_1 = ReadByName.new()
	return { _exp, _exp_1, _self_1[key](_self_1), ReadByName.new().inBrackets ~= nil }
end
local function readAtRunTime()
	local Commands = setmetatable({}, {
		__tostring = function()
			return "Commands"
		end,
	})
	Commands.__index = Commands
	function Commands.new()
		local self = setmetatable({}, Commands)
		self:constructor()
		return self
	end
	function Commands:constructor()
	end
	function Commands:onJump()
		return "jump"
	end
	function Commands:onRun()
		return "run"
	end
	function Commands:first()
		return self:onJump() .. self:onRun()
	end
	function Commands:handle(name)
		return self[`on{name}`]()
	end
	return { Commands.new():first(), Commands.new():handle("Jump"), Commands.new():handle("Run") }
end
local function readByAnotherFile()
	local other = Other.new()
	return { other:run(), other.readElsewhere(other, 1), other[keyOfOther](other) }
end
local function callEachOther()
	local Parity = setmetatable({}, {
		__tostring = function()
			return "Parity"
		end,
	})
	Parity.__index = Parity
	function Parity.new()
		local self = setmetatable({}, Parity)
		self:constructor()
		return self
	end
	function Parity:constructor()
	end
	function Parity:isEven(n)
		return n == 0 or self:isOdd(n - 1)
	end
	function Parity:isOdd(n)
		return n ~= 0 and self:isEven(n - 1)
	end
	function Parity:run()
		return { self:isEven(3), self:isOdd(3) }
	end
	return Parity.new():run()
end
local function level()
	local Checks = setmetatable({}, {
		__tostring = function()
			return "Checks"
		end,
	})
	Checks.__index = Checks
	function Checks.new()
		local self = setmetatable({}, Checks)
		self:constructor()
		return self
	end
	function Checks:constructor()
	end
	function Checks:refuse(text)
		error(text, 2)
	end
	function Checks:run()
		return (pcall(function()
			return self:refuse("no")
		end))
	end
	return Checks.new():run()
end
local function replaced()
	local Base = setmetatable({}, {
		__tostring = function()
			return "Base"
		end,
	})
	Base.__index = Base
	function Base.new()
		local self = setmetatable({}, Base)
		self:constructor()
		return self
	end
	function Base:constructor()
	end
	function Base:name()
		return "base"
	end
	function Base:run()
		return self:name()
	end
	local Replaced
	do
		local super = Base
		Replaced = setmetatable({}, {
			__tostring = function()
				return "Replaced"
			end,
			__index = super,
		})
		Replaced.__index = Replaced
		function Replaced.new(...)
			local self = setmetatable({}, Replaced)
			self:constructor(...)
			return self
		end
		function Replaced:constructor(...)
			super.constructor(self, ...)
		end
		function Replaced:name()
			return "replaced"
		end
	end
	return Replaced.new():run()
end
return {
	grid = grid,
	kinds = kinds,
	names = names,
	readByName = readByName,
	readAtRunTime = readAtRunTime,
	readByAnotherFile = readByAnotherFile,
	callEachOther = callEachOther,
	level = level,
	replaced = replaced,
	Grid = Grid,
}
