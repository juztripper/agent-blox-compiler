-- Compiled with roblox-ts v3.0.0
-- Lists made of other lists: rbxts-rs 0.3.1 used `table.clone`, which copies more than the values.
local function onlyValues()
	local list = { 1, 2 }
	list.tag = "original"
	setmetatable(list, {
		__metatable = "locked",
		__newindex = function()
			return error("read only")
		end,
	})
	local copy = table.move(list, 1, #list, 1, {})
	local _length = #list
	local _array = table.move(list, 1, _length, 1, table.create(_length + 1))
	_array[_length + 1] = 3
	local longer = _array
	copy[3] = 5
	return { #copy, copy.tag, #longer, longer.tag }
end
local function evaluationOrder()
	local log = {}
	local one = function(text)
		table.insert(log, text)
		return text
	end
	local many = function(...)
		local texts = { ... }
		table.insert(log, `({table.concat(texts, "")})`)
		return texts
	end
	local n = 0
	local _array = { one("a") }
	local _length = #_array
	local _list = many("b", "c")
	local _listLength = #_list
	table.move(_list, 1, _listLength, _length + 1, _array)
	_length += _listLength
	local _original = n
	n += 1
	_array[_length + 1] = `{_original}`
	_array[_length + 2] = one("d")
	local _list_1 = many()
	local _listLength_1 = #_list_1
	table.move(_list_1, 1, _listLength_1, _length + 3, _array)
	_length += _listLength_1
	local _list_2 = many("e")
	local _listLength_2 = #_list_2
	table.move(_list_2, 1, _listLength_2, _length + 3, _array)
	_length += _listLength_2
	local _original_1 = n
	n += 1
	_array[_length + 3] = `{_original_1}`
	_array[_length + 4] = `{n}`
	local built = _array
	return { table.concat(built, " "), table.concat(log, " ") }
end
local function listThatChanges()
	local list = { 1 }
	local add = function(value)
		table.insert(list, value)
		return list
	end
	local _length = #list
	local _array = table.move(list, 1, _length, 1, {})
	local _list = add(2)
	local _listLength = #_list
	table.move(_list, 1, _listLength, _length + 1, _array)
	_length += _listLength
	table.move(list, 1, #list, _length + 1, _array)
	local _exp = table.concat(_array, ", ")
	local _length_1 = #list
	local _array_1 = table.move(list, 1, _length_1, 1, table.create(_length_1 + 1))
	_array_1[_length_1 + 1] = #add(3)
	table.move(list, 1, #list, _length_1 + 2, _array_1)
	local _exp_1 = table.concat(_array_1, ", ")
	local _array_2 = { 0 }
	local _list_1 = add(4)
	local _length_2 = #_list_1
	table.move(_list_1, 1, _length_2, 2, _array_2)
	_array_2[_length_2 + 2] = 0
	return { _exp, _exp_1, table.concat(_array_2, ", ") }
end
local function firstValueWithStatements()
	local n = 5
	local _original = n
	n += 1
	local _array = { _original }
	local _list = { 1, 2 }
	local _length = #_list
	table.move(_list, 1, _length, 2, _array)
	_array[_length + 2] = n
	local _exp = table.concat(_array, ", ")
	n = 3
	local _array_1 = { n, n }
	local _list_1 = { n }
	table.move(_list_1, 1, #_list_1, 3, _array_1)
	local _exp_1 = table.concat(_array_1, ", ")
	n += 1
	local _array_2 = { n }
	local _original_1 = n
	n += 1
	_array_2[2] = _original_1
	local _list_2 = { n }
	local _length_1 = #_list_2
	table.move(_list_2, 1, _length_1, 3, _array_2)
	_array_2[_length_1 + 3] = n
	return { _exp, _exp_1, table.concat(_array_2, ", ") }
end
local function otherIterables()
	local _array = {}
	local _length = 0
	for _char in string.gmatch("ab", utf8.charpattern) do
		_length += 1
		_array[_length] = _char
	end
	_array[_length + 1] = "c"
	_length += 1
	for _v in {
		d = true,
	} do
		_length += 1
		_array[_length] = _v
	end
	_array[_length + 1] = "e"
	_length += 1
	for _char in string.gmatch("fg", utf8.charpattern) do
		_length += 1
		_array[_length] = _char
	end
	_array[_length + 1] = "h"
	local letters = _array
	local _exp = table.concat(letters, "")
	local _array_1 = { 0 }
	local _length_1 = 1
	for _char in string.gmatch("ab", utf8.charpattern) do
		_length_1 += 1
		_array_1[_length_1] = _char
	end
	local _exp_1 = #_array_1
	local _array_2 = { 1, 2 }
	local _length_2 = #_array_2
	for _char in string.gmatch("a", utf8.charpattern) do
		_length_2 += 1
		_array_2[_length_2] = _char
	end
	local _list = { 3 }
	local _listLength = #_list
	table.move(_list, 1, _listLength, _length_2 + 1, _array_2)
	_length_2 += _listLength
	_array_2[_length_2 + 1] = 4
	return { _exp, _exp_1, table.concat(_array_2, "") }
end
local function tuples()
	local _exp = table.concat({ pair() }, ", ")
	local _array = { pair() }
	local _length = #_array
	_array[_length + 1] = 3
	local _exp_1 = table.concat(_array, ", ")
	local _array_1 = { 0 }
	local _list = { pair() }
	local _length_1 = #_list
	table.move(_list, 1, _length_1, 2, _array_1)
	local _list_1 = { pair() }
	local _listLength = #_list_1
	table.move(_list_1, 1, _listLength, _length_1 + 2, _array_1)
	_length_1 += _listLength
	_array_1[_length_1 + 2] = 3
	return { _exp, _exp_1, table.concat(_array_1, ", ") }
end
return {
	onlyValues = onlyValues,
	evaluationOrder = evaluationOrder,
	listThatChanges = listThatChanges,
	firstValueWithStatements = firstValueWithStatements,
	otherIterables = otherIterables,
	tuples = tuples,
}
