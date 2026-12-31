-- Compiled with roblox-ts v3.0.0
-- The initializers of a class's properties are written into its constructor, where they read a parameter or a local of
-- the constructor instead of the variable around the class that has the same name.
local name = "outer"
local size = 1
local function parameter()
	local log = {}
	local Item = setmetatable({}, {
		__tostring = function()
			return "Item"
		end,
	})
	Item.__index = Item
	function Item.new(_name)
		local self = setmetatable({
			tag = nil,
			read = nil,
			short = nil,
			inner = nil,
		}, Item)
		self:constructor(_name)
		return self
	end
	function Item:constructor(_name)
		self.tag = name
		self.read = function()
			return name
		end
		self.short = {
			name = name,
		}
		self.inner = function(name)
			return name
		end
		_name ..= "!"
		table.insert(log, _name)
	end
	local item = Item.new("inner")
	local _length = #log
	local _array = table.move(log, 1, _length, 1, table.create(_length + 4))
	_array[_length + 1] = item.tag
	_array[_length + 2] = item.read()
	_array[_length + 3] = item.short.name
	_array[_length + 4] = item.inner("own")
	return _array
end
local function parameterProperty()
	local log = {}
	local Item = setmetatable({}, {
		__tostring = function()
			return "Item"
		end,
	})
	Item.__index = Item
	function Item.new(_name, _size)
		local self = setmetatable({
			name = nil,
			size = nil,
			tag = nil,
		}, Item)
		self:constructor(_name, _size)
		return self
	end
	function Item:constructor(_name, _size)
		if _size == nil then
			_size = #_name
		end
		self.name = _name
		self.size = _size
		self.tag = `{name} {size}`
		table.insert(log, `{_name} {_size}`)
	end
	local item = Item.new("four")
	local _length = #log
	local _array = table.move(log, 1, _length, 1, table.create(_length + 3))
	_array[_length + 1] = item.tag
	_array[_length + 2] = item.name
	_array[_length + 3] = item.size
	return _array
end
local function patterns()
	local Item = setmetatable({}, {
		__tostring = function()
			return "Item"
		end,
	})
	Item.__index = Item
	function Item.new(_param, ...)
		local self = setmetatable({}, Item)
		self:constructor(_param, ...)
		return self
	end
	function Item:constructor(_param, ...)
		local _name = _param.name
		local _binding = _param.list
		local _size = _binding[1]
		local rest = { ... }
		self.all = { name, `{size}` }
		self.counts = { #_name, _size, #rest }
	end
	local item = Item.new({
		name = "abc",
		list = { 7 },
	}, 1, 2)
	local _all = item.all
	local _length = #_all
	local _array = table.move(_all, 1, _length, 1, {})
	local _counts = item.counts
	table.move(_counts, 1, #_counts, _length + 1, _array)
	return _array
end
local make
local function beforeSuper()
	local log = {}
	local Base = setmetatable({}, {
		__tostring = function()
			return "Base"
		end,
	})
	Base.__index = Base
	function Base.new(value)
		local self = setmetatable({}, Base)
		self:constructor(value)
		return self
	end
	function Base:constructor(value)
		table.insert(log, value)
	end
	local Item
	do
		local super = Base
		Item = setmetatable({}, {
			__tostring = function()
				return "Item"
			end,
			__index = super,
		})
		Item.__index = Item
		function Item.new()
			local self = setmetatable({}, Item)
			self:constructor()
			return self
		end
		function Item:constructor()
			local _name = "local"
			local function _make()
				return " made"
			end
			super.constructor(self, _name .. _make())
			self.tag = name
			self.label = make()
			local _arg1 = self.tag
			local _arg2 = self.label
			-- ▼ Array.push ▼
			table.insert(log, _name)
			table.insert(log, _arg1)
			table.insert(log, _arg2)
			table.insert(log, _make())
			-- ▲ Array.push ▲
		end
	end
	Item.new()
	return log
end
function make()
	return "outer made"
end
-- the class's own name, and a name that no initializer uses
local function ownName()
	local Item = setmetatable({}, {
		__tostring = function()
			return "Item"
		end,
	})
	Item.__index = Item
	function Item.new(_Item, other)
		local self = setmetatable({}, Item)
		self:constructor(_Item, other)
		return self
	end
	function Item:constructor(_Item, other)
		self.value = Item.start
		self.sum = _Item + other
	end
	Item.start = 5
	local item = Item.new(1, 2)
	return { item.value, item.sum }
end
-- names that Luau can't have
local _gre = 1
local _end = 2
local function unusableNames()
	local Item = setmetatable({}, {
		__tostring = function()
			return "Item"
		end,
	})
	Item.__index = Item
	function Item.new(_gre_1, _end_1)
		local self = setmetatable({}, Item)
		self:constructor(_gre_1, _end_1)
		return self
	end
	function Item:constructor(_gre_1, _end_1)
		if _end_1 == nil then
			_end_1 = 7
		end
		self["end"] = _end_1
		self.size = _gre + _end
		self.size += _gre_1 * 10 + _end_1
	end
	local item = Item.new(3)
	return { item.size, item["end"] }
end
-- the constructor has temporaries of its own, which must not hide a renamed parameter
local result = 3
local function besideTemporaries()
	local Item = setmetatable({}, {
		__tostring = function()
			return "Item"
		end,
	})
	Item.__index = Item
	function Item.new(_result, run, _error)
		local self = setmetatable({}, Item)
		self:constructor(_result, run, _error)
		return self
	end
	function Item:constructor(_result, run, _error)
		local _exp = { 1, 2 }
		local _arg0 = function(a, b)
			return a + b
		end
		-- ▼ ReadonlyArray.reduce ▼
		local _result_1 = result
		for _i = 1, #_exp do
			_result_1 = _arg0(_result_1, _exp[_i], _i - 1, _exp)
		end
		-- ▲ ReadonlyArray.reduce ▲
		self.total = _result_1
		local _success, _error_1 = pcall(function()
			run()
		end)
		if not _success then
			self.total += _error_1
		end
		self.message = `{_error} {_result}`
	end
	local item = Item.new(7, function()
		error(10, 0)
	end, "not enough")
	return { item.total, item.message }
end
return {
	parameter = parameter,
	parameterProperty = parameterProperty,
	patterns = patterns,
	beforeSuper = beforeSuper,
	ownName = ownName,
	unusableNames = unusableNames,
	besideTemporaries = besideTemporaries,
}
