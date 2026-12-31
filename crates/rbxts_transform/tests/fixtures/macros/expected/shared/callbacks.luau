-- Compiled with roblox-ts v3.0.0
-- Callbacks written in the call of an array method (`macros/callbacks.rs`): a small one is the body of the loop, a longer
-- one is stored, and either only gets the arguments that it takes.
-- ▼ ReadonlyArray.map ▼
local _newValue = table.create(#list)
for _k, item in list do
	_newValue[_k] = item.left
end
-- ▲ ReadonlyArray.map ▲
local lefts = _newValue
-- ▼ ReadonlyArray.map ▼
local _newValue_1 = table.create(#list)
for _k, item in list do
	local index = _k - 1
	_newValue_1[_k] = item.left + index
end
-- ▲ ReadonlyArray.map ▲
local indexes = _newValue_1
-- ▼ ReadonlyArray.map ▼
local _newValue_2 = table.create(#list)
for _k, _v in list do
	_newValue_2[_k] = 1
end
-- ▲ ReadonlyArray.map ▲
local ones = _newValue_2
-- ▼ ReadonlyArray.mapFiltered ▼
local _newValue_3 = {}
local _length = 0
for _, item in list do
	local _result = item.name
	if _result ~= nil then
		_length += 1
		_newValue_3[_length] = _result
	end
end
-- ▲ ReadonlyArray.mapFiltered ▲
local names = _newValue_3
-- ▼ ReadonlyArray.mapFiltered ▼
local _newValue_4 = {}
local _length_1 = 0
for _k, _v in list do
	local _result = named(_v, _k - 1, list)
	if _result ~= nil then
		_length_1 += 1
		_newValue_4[_length_1] = _result
	end
end
-- ▲ ReadonlyArray.mapFiltered ▲
local called = _newValue_4
-- ▼ ReadonlyArray.some ▼
local _result = false
for _, _param in list do
	local left = _param.left
	if left > 1 then
		_result = true
		break
	end
end
-- ▲ ReadonlyArray.some ▲
local some = _result
-- ▼ ReadonlyArray.every ▼
local _result_1 = true
for _, item in list do
	if not (item.left > 1 and item.name ~= nil) then
		_result_1 = false
		break
	end
end
-- ▲ ReadonlyArray.every ▲
local every = _result_1
-- ▼ ReadonlyArray.find ▼
local _result_2
for _, item in list do
	if item.name == "a" then
		_result_2 = item
		break
	end
end
-- ▲ ReadonlyArray.find ▲
local found = _result_2
-- ▼ ReadonlyArray.findIndex ▼
local _result_3 = -1
for _i, item in list do
	local i = _i - 1
	if item.left == i then
		_result_3 = _i - 1
		break
	end
end
-- ▲ ReadonlyArray.findIndex ▲
local at = _result_3
-- may be nil: compared with true
-- ▼ ReadonlyArray.filter ▼
local _newValue_5 = {}
local _length_2 = 0
for _, item in list do
	if isFine(item) then
		_length_2 += 1
		_newValue_5[_length_2] = item
	end
end
-- ▲ ReadonlyArray.filter ▲
local maybe = _newValue_5
for _, item in list do
	use(item)
end
for _, item in list do
	local _result_4 = item.left + 1
	item.left = _result_4
end
for _, item in list do
	local _ = item.left
end
for _k, item in list do
	local i = _k - 1
	local double = item.left * 2
	if double > 1 then
		use(double, i)
	end
end
-- each item has its own locals
-- ▼ ReadonlyArray.map ▼
local _newValue_6 = table.create(#list)
for _k, item in list do
	_newValue_6[_k] = function()
		return item.left
	end
end
-- ▲ ReadonlyArray.map ▲
local later = _newValue_6
-- a callback that has to stay a function: it leaves early, writes to its parameter, or takes the list
local _arg0 = function(item)
	if item.left > 1 then
		return nil
	end
	use(item)
end
for _k, _v in list do
	_arg0(_v)
end
local _arg0_1 = function(item)
	item = {
		left = 1,
	}
	return item
end
-- ▼ ReadonlyArray.map ▼
local _newValue_7 = table.create(#list)
for _k, _v in list do
	_newValue_7[_k] = _arg0_1(_v)
end
-- ▲ ReadonlyArray.map ▲
local written = _newValue_7
local _arg0_2 = function(item, i, all)
	return #all > i
end
-- ▼ ReadonlyArray.filter ▼
local _newValue_8 = {}
local _length_3 = 0
for _k, _v in list do
	if _arg0_2(_v, _k - 1, list) then
		_length_3 += 1
		_newValue_8[_length_3] = _v
	end
end
-- ▲ ReadonlyArray.filter ▲
local whole = _newValue_8
local _arg0_3 = function(item, i)
	if i == nil then
		i = 1
	end
	return i
end
-- ▼ ReadonlyArray.map ▼
local _newValue_9 = table.create(#list)
for _k, _v in list do
	_newValue_9[_k] = _arg0_3(_v, _k - 1)
end
-- ▲ ReadonlyArray.map ▲
local defaults = _newValue_9
-- a longer one, which gains nothing
local _arg0_4 = function(item)
	use(item.left + 1, item.left + 2, item.left + 3, item.left + 4)
	use(item.left + 5, item.left + 6, item.left + 7, item.left + 8)
	use(item.left + 9, item.left + 10, item.left + 11, item.left + 12)
end
for _k, _v in list do
	_arg0_4(_v)
end
-- the parameter has the name of the list
local function shadow(items)
	-- ▼ ReadonlyArray.filter ▼
	local _newValue_10 = {}
	local _length_4 = 0
	for _, items in items do
		if items.left > 1 then
			_length_4 += 1
			_newValue_10[_length_4] = items
		end
	end
	-- ▲ ReadonlyArray.filter ▲
	-- ▼ ReadonlyArray.map ▼
	local _newValue_11 = table.create(#_newValue_10)
	for _k, items in _newValue_10 do
		_newValue_11[_k] = items.left
	end
	-- ▲ ReadonlyArray.map ▲
	return _newValue_11
end
-- the list is read once, before the callback can change it
local function once(bag)
	-- ▼ ReadonlyArray.filter ▼
	local _newValue_10 = {}
	local _length_4 = 0
	for _, item in bag.items do
		bag.items = {}
		if item.left > 1 then
			_length_4 += 1
			_newValue_10[_length_4] = item
		end
	end
	-- ▲ ReadonlyArray.filter ▲
	return _newValue_10
end
return {
	shadow = shadow,
	once = once,
	lefts = lefts,
	indexes = indexes,
	ones = ones,
	names = names,
	called = called,
	some = some,
	every = every,
	found = found,
	at = at,
	maybe = maybe,
	later = later,
	written = written,
	whole = whole,
	defaults = defaults,
}
