-- Compiled with roblox-ts v3.0.0
-- `list.push(...values)`: roblox-ts refuses a spread in a macro's arguments.
local function pushes(values)
	local list = { 1 }
	table.move(values, 1, #values, #list + 1, list)
	local _array = { 0 }
	local _length = #values
	table.move(values, 1, _length, 2, _array)
	_array[_length + 2] = 9
	table.move(_array, 1, #_array, #list + 1, list)
	local size = #list
	local _array_1 = { pair() }
	local _length_1 = #_array_1
	for _v in {
		[7] = true,
	} do
		_length_1 += 1
		_array_1[_length_1] = _v
	end
	table.move(_array_1, 1, #_array_1, #list + 1, list)
	local _array_2 = {}
	local _length_2 = 0
	for _v in {
		[8] = true,
	} do
		_length_2 += 1
		_array_2[_length_2] = _v
	end
	table.move(_array_2, 1, #_array_2, #list + 1, list)
	local _array_3 = { size }
	table.move(list, 1, #list, 2, _array_3)
	return _array_3
end
local function unshifts(values)
	local list = { 1 }
	-- ▼ Array.unshift ▼
	local _length = #values
	table.move(list, 1, #list, _length + 1, list)
	table.move(values, 1, _length, 1, list)
	-- ▲ Array.unshift ▲
	local _array = { 0 }
	table.move(values, 1, #values, 2, _array)
	-- ▼ Array.unshift ▼
	local _length_1 = #_array
	table.move(list, 1, #list, _length_1 + 1, list)
	table.move(_array, 1, _length_1, 1, list)
	-- ▲ Array.unshift ▲
	local size = #list
	local _array_1 = { size }
	table.move(list, 1, #list, 2, _array_1)
	return _array_1
end
local function ontoItself()
	local list = { 1, 2 }
	table.move(list, 1, #list, #list + 1, list)
	local _array = { 5 }
	table.move(list, 1, #list, 2, _array)
	table.move(_array, 1, #_array, #list + 1, list)
	local other = { 1, 2, 3 }
	-- ▼ Array.unshift ▼
	local _length = #other
	table.move(other, 1, #other, _length + 1, other)
	table.move(other, 1, _length, 1, other)
	-- ▲ Array.unshift ▲
	return { table.concat(list, ""), table.concat(other, "") }
end
local function order()
	local log = {}
	local list = { 1 }
	local old = list
	local receiver = function()
		table.insert(log, "list")
		return list
	end
	local values = function(n)
		table.insert(log, `{n}`)
		table.insert(list, n)
		list = {}
		return { n, n }
	end
	local _exp = receiver()
	local _arg0 = values(2)
	table.move(_arg0, 1, #_arg0, #_exp + 1, _exp)
	local _exp_1 = receiver()
	local _array = { 3 }
	local _list = values(4)
	local _length = #_list
	table.move(_list, 1, _length, 2, _array)
	local _list_1 = values(5)
	table.move(_list_1, 1, #_list_1, _length + 2, _array)
	table.move(_array, 1, #_array, #_exp_1 + 1, _exp_1)
	return { table.concat(old, ""), table.concat(list, ""), table.concat(log, " ") }
end
local function withoutList(list)
	local _result = list
	if _result ~= nil then
		local _arg0 = { 1, 2 }
		table.move(_arg0, 1, #_arg0, #_result + 1, _result)
		_result = #_result
	end
	local _result_1 = list
	if _result_1 ~= nil then
		_result_1 = #_result_1
	end
	return { _result, _result_1 }
end
local Bag
do
	Bag = setmetatable({}, {
		__tostring = function()
			return "Bag"
		end,
	})
	Bag.__index = Bag
	function Bag.new(...)
		local self = setmetatable({}, Bag)
		return self:constructor(...) or self
	end
	function Bag:constructor()
		self.items = { 1 }
	end
	function Bag:add(...)
		local items = { ... }
		local _exp = self.items
		table.move(items, 1, #items, #_exp + 1, _exp)
		return #_exp
	end
	function Bag:addTwice()
		local _exp = self.items
		local _arg0 = self.items
		table.move(_arg0, 1, #_arg0, #_exp + 1, _exp)
		return #_exp
	end
end
local function flattened(lists)
	local all = {}
	for _, list in lists do
		table.move(list, 1, #list, #all + 1, all)
	end
	local _length = #all
	local _array = table.move(all, 1, _length, 1, table.create(_length + 2))
	_array[_length + 1] = Bag.new():add(2, 3)
	_array[_length + 2] = Bag.new():addTwice()
	return _array
end
return {
	pushes = pushes,
	unshifts = unshifts,
	ontoItself = ontoItself,
	order = order,
	withoutList = withoutList,
	flattened = flattened,
	Bag = Bag,
}
