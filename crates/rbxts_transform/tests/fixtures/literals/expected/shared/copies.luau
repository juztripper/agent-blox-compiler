-- Compiled with roblox-ts v3.0.0
local function copy(list)
	return table.clone(list)
end
local function added(list, item)
	local _array = table.clone(list)
	local _length = #_array
	_array[_length + 1] = item
	return _array
end
local function joined(list, others)
	local _array = table.clone(list)
	local _length = #_array
	local _othersLength = #others
	table.move(others, 1, _othersLength, _length + 1, _array)
	_length += _othersLength
	_array[_length + 1] = 1
	return _array
end
local function inFront(list, item)
	local _array = { item }
	local _length = #_array
	table.move(list, 1, #list, _length + 1, _array)
	return _array
end
local function fromTuple()
	return { pair() }
end
local function fromTupleAnd()
	local _array = { pair() }
	local _length = #_array
	_array[_length + 1] = 3
	return _array
end
local function written()
	local _array = { 1, 2 }
	local _length = #_array
	_array[_length + 1] = 3
	return _array
end
local function beforeAChange(list)
	local _exp = table.clone(list)
	table.insert(list, 1)
	local _exp_1 = #list
	local _array = table.clone(list)
	local _length = #_array
	table.insert(list, 2)
	_array[_length + 1] = #list
	return print(_exp, _exp_1, _array)
end
return {
	copy = copy,
	added = added,
	joined = joined,
	inFront = inFront,
	fromTuple = fromTuple,
	fromTupleAnd = fromTupleAnd,
	written = written,
	beforeAChange = beforeAChange,
}
