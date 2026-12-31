-- Compiled with roblox-ts v3.0.0
-- The initializers of a class's properties are written into its constructor, where they read a parameter or a local of
-- the constructor instead of the variable around the class that has the same name.
local name = "outer"
local size = 1
local function parameter()
	local log = {}
	local Item
	do
		Item = setmetatable({}, {
			__tostring = function()
				return "Item"
			end,
		})
		Item.__index = Item
		function Item.new(...)
			local self = setmetatable({}, Item)
			return self:constructor(...) or self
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
	end
	local item = Item.new("inner")
	local _array = table.clone(log)
	local _length = #_array
	_array[_length + 1] = item.tag
	_array[_length + 2] = item.read()
	_array[_length + 3] = item.short.name
	_array[_length + 4] = item.inner("own")
	return _array
end
local function parameterProperty()
	local log = {}
	local Item
	do
		Item = setmetatable({}, {
			__tostring = function()
				return "Item"
			end,
		})
		Item.__index = Item
		function Item.new(...)
			local self = setmetatable({}, Item)
			return self:constructor(...) or self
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
	end
	local item = Item.new("four")
	local _array = table.clone(log)
	local _length = #_array
	_array[_length + 1] = item.tag
	_array[_length + 2] = item.name
	_array[_length + 3] = item.size
	return _array
end
local function patterns()
	local Item
	do
		Item = setmetatable({}, {
			__tostring = function()
				return "Item"
			end,
		})
		Item.__index = Item
		function Item.new(...)
			local self = setmetatable({}, Item)
			return self:constructor(...) or self
		end
		function Item:constructor(_param, ...)
			local _name = _param.name
			local _binding = _param.list
			local _size = _binding[1]
			local rest = { ... }
			self.all = { name, `{size}` }
			self.counts = { #_name, _size, #rest }
		end
	end
	local item = Item.new({
		name = "abc",
		list = { 7 },
	}, 1, 2)
	local _array = table.clone(item.all)
	local _length = #_array
	local _array_1 = item.counts
	table.move(_array_1, 1, #_array_1, _length + 1, _array)
	return _array
end
local make
local function beforeSuper()
	local log = {}
	local Base
	do
		Base = setmetatable({}, {
			__tostring = function()
				return "Base"
			end,
		})
		Base.__index = Base
		function Base.new(...)
			local self = setmetatable({}, Base)
			return self:constructor(...) or self
		end
		function Base:constructor(value)
			table.insert(log, value)
		end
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
		function Item.new(...)
			local self = setmetatable({}, Item)
			return self:constructor(...) or self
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
			local _arg3 = _make()
			-- ▼ Array.push ▼
			table.insert(log, _name)
			table.insert(log, _arg1)
			table.insert(log, _arg2)
			table.insert(log, _arg3)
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
	local Item
	do
		Item = setmetatable({}, {
			__tostring = function()
				return "Item"
			end,
		})
		Item.__index = Item
		function Item.new(...)
			local self = setmetatable({}, Item)
			return self:constructor(...) or self
		end
		function Item:constructor(_Item, other)
			self.value = Item.start
			self.sum = _Item + other
		end
		Item.start = 5
	end
	local item = Item.new(1, 2)
	return { item.value, item.sum }
end
return {
	parameter = parameter,
	parameterProperty = parameterProperty,
	patterns = patterns,
	beforeSuper = beforeSuper,
	ownName = ownName,
}
