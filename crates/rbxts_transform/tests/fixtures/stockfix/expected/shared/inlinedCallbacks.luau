-- Compiled from src/shared/inlinedCallbacks.ts
-- Callbacks that become the body of their loop: rbxts-rs 0.3.1 named the loop's own variables as the program's.
-- the loop's unused key hid the program's `_`
local function outerUnderscore()
	local _ = 2
	-- ▼ ReadonlyArray.filter ▼
	local kept = {}
	local _length = 0
	for _1, x in { 1, 2, 3 } do
		if x > _ then
			_length += 1
			kept[_length] = x
		end
	end
	-- ▲ ReadonlyArray.filter ▲
	-- ▼ ReadonlyArray.find ▼
	local found
	for _1, x in { 1, 2 } do
		if x == _ then
			found = x
			break
		end
	end
	-- ▲ ReadonlyArray.find ▲
	local seen = {}
	for _1, v in {
		a = 1,
	} do
		table.insert(seen, _ + v)
	end
	for _, _ in { 10 } do
		for _1, x in { 1 } do
			table.insert(seen, x + _)
		end
	end
	local _array = { #kept, found }
	local _length_1 = #_array
	table.move(seen, 1, #seen, _length_1 + 1, _array)
	return _array
end
-- `_ += x` was a write to the loop's key
local function writtenUnderscore()
	local _ = 0
	for _1, x in { 1, 2, 3 } do
		_ += x
	end
	return _
end
-- loops in loops do not need to number the keys that nothing reads
local function nestedLoops(rows)
	local sum = 0
	for _, row in rows do
		for _, x in row do
			sum += x
		end
	end
	return sum
end
-- `for _k, _k in rows` lost the index
local function itemNamedAsKey()
	local _k_1 = 100
	local _exp = { 7, 8 }
	-- ▼ ReadonlyArray.map ▼
	local _newValue = table.create(#_exp)
	for _k_2, _k in _exp do
		local i = _k_2 - 1
		_newValue[_k_2] = i
	end
	-- ▲ ReadonlyArray.map ▲
	local _exp_1 = _newValue[2]
	local _exp_2 = { 10, 20 }
	-- ▼ ReadonlyArray.map ▼
	local _newValue_1 = table.create(#_exp_2)
	for _k_2, _k in _exp_2 do
		_newValue_1[_k_2] = _k * 2
	end
	-- ▲ ReadonlyArray.map ▲
	local _exp_3 = _newValue_1[2]
	-- ▼ ReadonlyArray.findIndex ▼
	local _result = -1
	for _i_1, _i in { 10, 20 } do
		if _i == 20 then
			_result = _i_1 - 1
			break
		end
	end
	-- ▲ ReadonlyArray.findIndex ▲
	-- ▼ ReadonlyArray.find ▼
	local _result_1
	for _i, _v in { 5, 6 } do
		local n = _i - 1
		if n == 1 then
			_result_1 = _v
			break
		end
	end
	-- ▲ ReadonlyArray.find ▲
	-- ▼ ReadonlyArray.filter ▼
	local _newValue_2 = {}
	local _length = 0
	for _k, _v in { 10, 20 } do
		local i = _k - 1
		if i == 1 then
			_length += 1
			_newValue_2[_length] = _v
		end
	end
	-- ▲ ReadonlyArray.filter ▲
	local _exp_4 = _newValue_2[1]
	-- ▼ ReadonlyArray.every ▼
	local _result_2 = true
	for _k_2, _k in { 10, 20 } do
		local i = _k_2 - 1
		if not (i < 2) then
			_result_2 = false
			break
		end
	end
	-- ▲ ReadonlyArray.every ▲
	local _exp_5 = { 1, 2 }
	-- ▼ ReadonlyArray.map ▼
	local _newValue_3 = table.create(#_exp_5)
	for _k_2, _k_1 in _exp_5 do
		local _k = _k_2 - 1
		_newValue_3[_k_2] = _k_1 * _k
	end
	-- ▲ ReadonlyArray.map ▲
	local _exp_6 = _newValue_3[2]
	local _exp_7 = { 1, 2 }
	-- ▼ ReadonlyArray.map ▼
	local _newValue_4 = table.create(#_exp_7)
	for _k_2, _k in _exp_7 do
		local i = _k_2 - 1
		_newValue_4[_k_2] = _k * i + _k_1
	end
	-- ▲ ReadonlyArray.map ▲
	return { _exp_1, _exp_3, _result, _result_1, _exp_4, _result_2, _exp_6, _newValue_4[2] }
end
-- a level counts the functions on the stack, so the callback has to stay one: without it, the error has no position
local function errorLevel()
	local _, message = pcall(function()
		local _arg0 = function(x)
			if x == 1 then
				error("bad", 2)
			end
		end
		for _k, _v in { 1 } do
			_arg0(_v)
		end
		return nil
	end)
	return (string.match(message, "^.+:%d+: bad$")) ~= nil
end
-- `reduce`: the first parameter is the result itself, unless a function keeps it or something else has its name
local function reduced(list)
	-- ▼ ReadonlyArray.reduce ▼
	local total = 0
	for _i = 1, #list do
		local x = list[_i]
		total += x
	end
	-- ▲ ReadonlyArray.reduce ▲
	-- ▼ ReadonlyArray.reduce ▼
	if #list == 0 then
		error("Attempted to call `ReadonlyArray.reduce()` on an empty array without an initialValue.")
	end
	local largest = list[1]
	for _i = 2, #list do
		local b = list[_i]
		largest = math.max(largest, b)
	end
	-- ▲ ReadonlyArray.reduce ▲
	-- ▼ ReadonlyArray.reduce ▼
	local byIndex = 0
	for _i = 1, #list do
		local x = list[_i]
		local i = _i - 1
		byIndex += x * i
	end
	-- ▲ ReadonlyArray.reduce ▲
	-- ▼ ReadonlyArray.reduce ▼
	local counts = {}
	for _i = 1, #list do
		local x = list[_i]
		counts[x] = (counts[x] or 0) + 1
	end
	-- ▲ ReadonlyArray.reduce ▲
	local kept = {}
	-- ▼ ReadonlyArray.reduce ▼
	local _result = 0
	for _i = 1, #list do
		local x = list[_i]
		local sum = _result
		table.insert(kept, function()
			return sum
		end)
		_result = sum + x
	end
	-- ▲ ReadonlyArray.reduce ▲
	-- ▼ ReadonlyArray.reduce ▼
	local nested = 0
	for _i = 1, #list do
		local x = list[_i]
		-- ▼ ReadonlyArray.reduce ▼
		local _result_1 = 0
		for _i_1 = 1, #list do
			local y = list[_i_1]
			_result_1 += y * x
		end
		-- ▲ ReadonlyArray.reduce ▲
		nested += _result_1
	end
	-- ▲ ReadonlyArray.reduce ▲
	local _array = { total, largest, byIndex, counts[2] }
	local _length = #_array
	-- ▼ ReadonlyArray.map ▼
	local _newValue = table.create(#kept)
	local _last = if getmetatable(kept) == nil then table.maxn(kept) else math.huge
	for _k, read in kept do
		if _k > _last then
			continue
		end
		_newValue[_k] = read()
	end
	-- ▲ ReadonlyArray.map ▲
	local _listLength = #_newValue
	table.move(_newValue, 1, _listLength, _length + 1, _array)
	_length += _listLength
	_array[_length + 1] = nested
	return _array
end
-- a name for what the callback doesn't use is no name for what `filter` does
local function firstTwo(list)
	-- ▼ ReadonlyArray.filter ▼
	local _newValue = {}
	local _length = 0
	for _k, _v in list do
		local i = _k - 1
		if i < 2 then
			_length += 1
			_newValue[_length] = _v
		end
	end
	-- ▲ ReadonlyArray.filter ▲
	return _newValue
end
-- the loop of `map` fills the map or set itself
local function filled(list)
	local squares = {}
	for _, x in list do
		squares[x] = x * x
	end
	local places = {}
	for _k, x in list do
		local i = _k - 1
		places[`n{x}`] = i
	end
	local halves = {}
	for _, x in list do
		halves[x / 2] = true
	end
	local function doubled(x)
		return { x, x * 2 }
	end
	-- ▼ ReadonlyArray.map ▼
	local _newValue = table.create(#list)
	for _k, _v in list do
		_newValue[_k] = doubled(_v, _k - 1, list)
	end
	-- ▲ ReadonlyArray.map ▲
	local byFunction = {}
	for _, _v in _newValue do
		byFunction[_v[1]] = _v[2]
	end
	local _exp = squares[3]
	local _exp_1 = places.n4
	local _exp_2 = halves[1.5] ~= nil
	-- ▼ ReadonlySet.size ▼
	local _size = 0
	for _ in halves do
		_size += 1
	end
	-- ▲ ReadonlySet.size ▲
	return { _exp, _exp_1, _exp_2, _size, byFunction[4] }
end
-- a `return` before the end goes on with the next item
local function earlyReturns(list)
	local seen = {}
	local _last = if getmetatable(list) == nil then table.maxn(list) else math.huge
	for _k, x in list do
		if _k > _last then
			continue
		end
		if x < 3 then
			continue
		end
		if x == 4 then
			table.insert(seen, -x)
			continue
		end
		table.insert(seen, x)
	end
	-- ▼ ReadonlyArray.map ▼
	local sizes = table.create(#list)
	for _k, x in list do
		if x < 3 then
			sizes[_k] = "small"
			continue
		elseif x < 5 then
			sizes[_k] = "medium"
			continue
		end
		sizes[_k] = "large"
	end
	-- ▲ ReadonlyArray.map ▲
	-- ▼ ReadonlyArray.filter ▼
	local kept = {}
	local _length = 0
	local _last_1 = if getmetatable(list) == nil then table.maxn(list) else math.huge
	for _k, x in list do
		if _k > _last_1 then
			continue
		end
		if x < 3 then
			_length += 1
			kept[_length] = x
			continue
		end
		table.insert(seen, x * 10)
		if x > 4 then
			_length += 1
			kept[_length] = x
		end
	end
	-- ▲ ReadonlyArray.filter ▲
	-- ▼ ReadonlyArray.find ▼
	local found
	for _, x in list do
		if x < 3 then
			continue
		end
		if x % 2 == 0 then
			found = x
			break
		end
	end
	-- ▲ ReadonlyArray.find ▲
	-- ▼ ReadonlyArray.findIndex ▼
	local index = -1
	for _i, x in list do
		if x > 3 then
			index = _i - 1
			break
		end
	end
	-- ▲ ReadonlyArray.findIndex ▲
	-- ▼ ReadonlyArray.some ▼
	local some = false
	for _, x in list do
		if x < 3 then
			continue
		end
		if x > 9 then
			some = true
			break
		end
	end
	-- ▲ ReadonlyArray.some ▲
	-- ▼ ReadonlyArray.every ▼
	local every = true
	for _, x in list do
		if x < 3 then
			continue
		end
		if not (x > 3) then
			every = false
			break
		end
	end
	-- ▲ ReadonlyArray.every ▲
	-- ▼ ReadonlyArray.mapFiltered ▼
	local halves = {}
	local _length_1 = 0
	for _, x in list do
		if x % 2 == 1 then
			continue
		end
		local _result = x / 2
		if _result ~= nil then
			_length_1 += 1
			halves[_length_1] = _result
		end
	end
	-- ▲ ReadonlyArray.mapFiltered ▲
	-- ▼ ReadonlyArray.reduce ▼
	local total = 0
	for _i = 1, #list do
		local x = list[_i]
		if x == 2 then
			continue
		end
		if x == 3 then
			total *= 10
			continue
		end
		total += x
	end
	-- ▲ ReadonlyArray.reduce ▲
	for name, count in {
		a = 1,
		b = 2,
	} do
		if name == "a" then
			continue
		end
		table.insert(seen, count)
	end
	local _length_2 = #seen
	local _array = table.move(seen, 1, _length_2, 1, table.create(_length_2 + 1))
	_array[_length_2 + 1] = table.concat(sizes, ", ")
	local _listLength = #kept
	table.move(kept, 1, _listLength, _length_2 + 2, _array)
	_length_2 += _listLength
	_array[_length_2 + 2] = found
	_array[_length_2 + 3] = index
	_array[_length_2 + 4] = some
	_array[_length_2 + 5] = every
	local _listLength_1 = #halves
	table.move(halves, 1, _listLength_1, _length_2 + 6, _array)
	_length_2 += _listLength_1
	_array[_length_2 + 6] = total
	return _array
end
-- callbacks that return from a loop, or hide the item where they return, stay functions
local function returnsFromInside(list)
	local _arg0 = function(x)
		for _, y in list do
			if y > x then
				return y
			end
		end
		return 0
	end
	-- ▼ ReadonlyArray.map ▼
	local _next = table.create(#list)
	for _k, _v in list do
		_next[_k] = _arg0(_v)
	end
	-- ▲ ReadonlyArray.map ▲
	local _arg0_1 = function(x)
		if x > 1 then
			local x = 5
			return x > 2
		end
		return false
	end
	-- ▼ ReadonlyArray.filter ▼
	local hidden = {}
	local _length = 0
	for _k, _v in list do
		if _arg0_1(_v) then
			_length += 1
			hidden[_length] = _v
		end
	end
	-- ▲ ReadonlyArray.filter ▲
	local _length_1 = #_next
	local _array = table.move(_next, 1, _length_1, 1, {})
	table.move(hidden, 1, #hidden, _length_1 + 1, _array)
	return _array
end
-- one value is written into its loop however long it is
local function longValues(list)
	local clicks = {}
	-- ▼ ReadonlyArray.map ▼
	local rows = table.create(#list)
	local _last = if getmetatable(list) == nil then table.maxn(list) else math.huge
	for _k, x in list do
		if _k > _last then
			continue
		end
		local i = _k - 1
		table.insert(clicks, function()
			return x + i
		end)
		rows[_k] = {
			id = `row-{x}`,
			position = {
				x = x * 10,
				y = i * 20,
				width = 100 + x,
				height = 20,
				isWide = x > 2,
			},
			style = {
				font = "Title",
				size = 12 + x,
				color = {
					r = x / 255,
					g = 0,
					b = 1,
				},
				padding = { 1, 2, 3, x },
			},
			children = { {
				id = `label-{x}`,
				text = `{x}`,
			}, {
				id = `icon-{x}`,
				text = if x > 2 then "big" else "small",
			} },
			onClick = #clicks,
		}
	end
	-- ▲ ReadonlyArray.map ▲
	local _array = { rows[2].id, rows[2].position.y, rows[3].children[2].text }
	-- ▼ ReadonlyArray.map ▼
	local _newValue = table.create(#clicks)
	local _last_1 = if getmetatable(clicks) == nil then table.maxn(clicks) else math.huge
	for _k, click in clicks do
		if _k > _last_1 then
			continue
		end
		_newValue[_k] = click()
	end
	-- ▲ ReadonlyArray.map ▲
	table.move(_newValue, 1, #_newValue, 4, _array)
	return _array
end
-- `filter` only counts where nothing else is asked of its list
local function counted(list, more)
	local calls = 0
	local function isLarge(x)
		calls += 1
		return x > 2
	end
	-- ▼ ReadonlyArray.filter ▼
	local large = 0
	for _, x in list do
		if x > 2 then
			large += 1
		end
	end
	-- ▲ ReadonlyArray.filter ▲
	-- ▼ ReadonlyArray.filter ▼
	local _count = 0
	for _k, _v in list do
		if isLarge(_v, _k - 1, list) then
			_count += 1
		end
	end
	-- ▲ ReadonlyArray.filter ▲
	local isNone = _count == 0
	-- ▼ ReadonlyArray.filter ▼
	local ends = {}
	local _length = 0
	for _k, x in list do
		local i = _k - 1
		if i == 0 then
			_length += 1
			ends[_length] = x
			continue
		end
		if i == #list - 1 then
			_length += 1
			ends[_length] = x
		end
	end
	-- ▲ ReadonlyArray.filter ▲
	local _exp = calls
	local _result = more
	if _result then
		-- ▼ ReadonlyArray.filter ▼
		local _count_1 = 0
		for _, x in _result do
			if x > 1 then
				_count_1 += 1
			end
		end
		-- ▲ ReadonlyArray.filter ▲
		_result = _count_1
	end
	local _exp_1 = #ends
	-- ▼ ReadonlyArray.filter ▼
	local _count_1 = 0
	for _, x in list do
		-- ▼ ReadonlyArray.filter ▼
		local _count_2 = 0
		for _, y in list do
			if y > x then
				_count_2 += 1
			end
		end
		-- ▲ ReadonlyArray.filter ▲
		if _count_2 > 1 then
			_count_1 += 1
		end
	end
	-- ▲ ReadonlyArray.filter ▲
	return { large, isNone, _exp, _result or "none", _exp_1, _count_1 }
end
return {
	outerUnderscore = outerUnderscore,
	writtenUnderscore = writtenUnderscore,
	nestedLoops = nestedLoops,
	itemNamedAsKey = itemNamedAsKey,
	errorLevel = errorLevel,
	reduced = reduced,
	firstTwo = firstTwo,
	filled = filled,
	earlyReturns = earlyReturns,
	returnsFromInside = returnsFromInside,
	longValues = longValues,
	counted = counted,
}
