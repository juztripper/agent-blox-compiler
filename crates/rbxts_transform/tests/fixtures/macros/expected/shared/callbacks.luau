-- Compiled from src/shared/callbacks.ts
-- Callbacks written in the call of an array method (`macros/callbacks.rs`): a small one is the body of the loop, a longer
-- one is stored, and either only gets the arguments that it takes.
-- ▼ ReadonlyArray.map ▼
local lefts = table.create(#list)
for _k, item in list do
	lefts[_k] = item.left
end
-- ▲ ReadonlyArray.map ▲
-- ▼ ReadonlyArray.map ▼
local indexes = table.create(#list)
for _k, item in list do
	local index = _k - 1
	indexes[_k] = item.left + index
end
-- ▲ ReadonlyArray.map ▲
-- ▼ ReadonlyArray.map ▼
local ones = table.create(#list)
for _k, _v in list do
	ones[_k] = 1
end
-- ▲ ReadonlyArray.map ▲
-- ▼ ReadonlyArray.mapFiltered ▼
local names = {}
local _length = 0
for _, item in list do
	local _result = item.name
	if _result ~= nil then
		_length += 1
		names[_length] = _result
	end
end
-- ▲ ReadonlyArray.mapFiltered ▲
-- ▼ ReadonlyArray.mapFiltered ▼
local called = {}
local _length_1 = 0
local _last = if getmetatable(list) == nil then table.maxn(list) else math.huge
for _k, _v in list do
	if _k > _last then
		continue
	end
	local _result = named(_v, _k - 1, list)
	if _result ~= nil then
		_length_1 += 1
		called[_length_1] = _result
	end
end
-- ▲ ReadonlyArray.mapFiltered ▲
-- ▼ ReadonlyArray.some ▼
local some = false
for _, _item in list do
	local left = _item.left
	if left > 1 then
		some = true
		break
	end
end
-- ▲ ReadonlyArray.some ▲
-- ▼ ReadonlyArray.every ▼
local every = true
for _, item in list do
	if not (item.left > 1 and item.name ~= nil) then
		every = false
		break
	end
end
-- ▲ ReadonlyArray.every ▲
-- ▼ ReadonlyArray.find ▼
local found
for _, item in list do
	if item.name == "a" then
		found = item
		break
	end
end
-- ▲ ReadonlyArray.find ▲
-- ▼ ReadonlyArray.findIndex ▼
local at = -1
for _i, item in list do
	local i = _i - 1
	if item.left == i then
		at = _i - 1
		break
	end
end
-- ▲ ReadonlyArray.findIndex ▲
-- may be nil: compared with true
-- ▼ ReadonlyArray.filter ▼
local maybe = {}
local _length_2 = 0
local _last_1 = if getmetatable(list) == nil then table.maxn(list) else math.huge
for _k, item in list do
	if _k > _last_1 then
		continue
	end
	if isFine(item) then
		_length_2 += 1
		maybe[_length_2] = item
	end
end
-- ▲ ReadonlyArray.filter ▲
local _last_2 = if getmetatable(list) == nil then table.maxn(list) else math.huge
for _k, item in list do
	if _k > _last_2 then
		continue
	end
	use(item)
end
for _, item in list do
	item.left += 1
end
for _, item in list do
	local _ = item.left
end
local _last_3 = if getmetatable(list) == nil then table.maxn(list) else math.huge
for _k, item in list do
	if _k > _last_3 then
		continue
	end
	local i = _k - 1
	local double = item.left * 2
	if double > 1 then
		use(double, i)
	end
end
-- each item has its own locals
-- ▼ ReadonlyArray.map ▼
local later = table.create(#list)
for _k, item in list do
	later[_k] = function()
		return item.left
	end
end
-- ▲ ReadonlyArray.map ▲
-- a callback that leaves early, and some that have to stay functions: they write to a parameter, or take the list
local _last_4 = if getmetatable(list) == nil then table.maxn(list) else math.huge
for _k, item in list do
	if _k > _last_4 then
		continue
	end
	if item.left > 1 then
		continue
	end
	use(item)
end
local _arg0 = function(item)
	item = {
		left = 1,
	}
	return item
end
-- ▼ ReadonlyArray.map ▼
local written = table.create(#list)
for _k, _v in list do
	written[_k] = _arg0(_v)
end
-- ▲ ReadonlyArray.map ▲
local _arg0_1 = function(item, i, all)
	return #all > i
end
-- ▼ ReadonlyArray.filter ▼
local whole = {}
local _length_3 = 0
for _k, _v in list do
	if _arg0_1(_v, _k - 1, list) then
		_length_3 += 1
		whole[_length_3] = _v
	end
end
-- ▲ ReadonlyArray.filter ▲
local _arg0_2 = function(item, i)
	if i == nil then
		i = 1
	end
	return i
end
-- ▼ ReadonlyArray.map ▼
local defaults = table.create(#list)
for _k, _v in list do
	defaults[_k] = _arg0_2(_v, _k - 1)
end
-- ▲ ReadonlyArray.map ▲
-- a longer one, which gains nothing
local _arg0_3 = function(item)
	use(item.left + 1, item.left + 2, item.left + 3, item.left + 4)
	use(item.left + 5, item.left + 6, item.left + 7, item.left + 8)
	use(item.left + 9, item.left + 10, item.left + 11, item.left + 12)
end
local _last_5 = if getmetatable(list) == nil then table.maxn(list) else math.huge
for _k, _v in list do
	if _k > _last_5 then
		continue
	end
	_arg0_3(_v)
end
-- the parameter has the name of the list
local function shadow(items)
	-- ▼ ReadonlyArray.filter ▼
	local _newValue = {}
	local _length_4 = 0
	for _, items in items do
		if items.left > 1 then
			_length_4 += 1
			_newValue[_length_4] = items
		end
	end
	-- ▲ ReadonlyArray.filter ▲
	-- ▼ ReadonlyArray.map ▼
	local _newValue_1 = table.create(#_newValue)
	for _k, items in _newValue do
		_newValue_1[_k] = items.left
	end
	-- ▲ ReadonlyArray.map ▲
	return _newValue_1
end
-- the list is read once, before the callback can change it
local function once(bag)
	-- ▼ ReadonlyArray.filter ▼
	local _newValue = {}
	local _length_4 = 0
	for _, item in bag.items do
		bag.items = {}
		if item.left > 1 then
			_length_4 += 1
			_newValue[_length_4] = item
		end
	end
	-- ▲ ReadonlyArray.filter ▲
	return _newValue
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
