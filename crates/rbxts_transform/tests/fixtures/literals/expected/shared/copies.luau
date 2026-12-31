-- Compiled from src/shared/copies.ts
local function copy(list)
	return table.move(list, 1, #list, 1, {})
end
local function added(list, item)
	local _length = #list
	local _array = table.move(list, 1, _length, 1, table.create(_length + 1))
	_array[_length + 1] = item
	return _array
end
local function joined(list, others)
	local _length = #list
	local _array = table.move(list, 1, _length, 1, {})
	local _listLength = #others
	table.move(others, 1, _listLength, _length + 1, _array)
	_length += _listLength
	_array[_length + 1] = 1
	return _array
end
local function inFront(list, item)
	local _array = { item }
	table.move(list, 1, #list, 2, _array)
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
	local _exp = table.move(list, 1, #list, 1, {})
	table.insert(list, 1)
	local _exp_1 = #list
	local _length = #list
	local _array = table.move(list, 1, _length, 1, table.create(_length + 1))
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
