-- Compiled with roblox-ts v3.0.0
-- `ArrayLike` is an array whose methods nobody needs: roblox-ts did not add 1 to its indexes.
local function last(list)
	return list[#list]
end
local function reads(list, i)
	local first = list[1]
	local second = list[2]
	local sum = 0
	do
		local k = 0
		while k < #list do
			sum += list[k + 1]
			k += 1
		end
	end
	local _exp = list[1]
	local _exp_1 = list[i + 1]
	local _exp_2 = last(list)
	local _result = list
	if _result ~= nil then
		_result = _result[1]
	end
	return { _exp, _exp_1, first, second, _exp_2, sum, _result }
end
-- a field that a type adds to an array is no index: roblox-ts added 1 to its name
local function named()
	local list = { 1, 2 }
	local key = "label"
	list.label = "a"
	list[key] = `{list.label}b`
	local label = list.label
	local before = { list[1], list.label, label }
	list.label = nil
	local _length = #before
	local _array = table.move(before, 1, _length, 1, table.create(_length + 1))
	local _condition = list[key]
	if _condition == nil then
		_condition = "none"
	end
	_array[_length + 1] = _condition
	return _array
end
return {
	reads = reads,
	named = named,
}
