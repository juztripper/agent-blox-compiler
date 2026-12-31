-- Compiled with roblox-ts v3.0.0
-- macros in optional chains, chained macros, macro values as operands, element access calls
local function optional(maybeArr, maybeMap)
	if maybeArr then
		table.insert(maybeArr, 1)
	end
	local size = maybeArr and #maybeArr
	local value = maybeMap and maybeMap.a
	if maybeMap then
		maybeMap.b = 2
	end
	print(size, value)
end
local function chained(set, map, arr)
	set.a = true
	set.b = true
	local both = set
	map.a = 1
	map.b = 2
	table.sort(arr)
	-- ▼ ReadonlyArray.map ▼
	local _newValue = table.create(#arr)
	for _k, v in arr do
		_newValue[_k] = v + 1
	end
	-- ▲ ReadonlyArray.map ▲
	local sorted = _newValue
	-- ▼ ReadonlyArray.filter ▼
	local _newValue_1 = {}
	local _length = 0
	for _, v in arr do
		if v > 0 then
			_length += 1
			_newValue_1[_length] = v
		end
	end
	-- ▲ ReadonlyArray.filter ▲
	print(both, sorted, #_newValue_1)
end
local function operands(arr, getArr, f, t)
	table.insert(getArr(), f())
	table.insert(arr, #arr)
	table.insert(arr, #arr + 1, f())
	if table.find(arr, f()) ~= nil then
		print(typeof(f()) == t)
	end
	print(table.find(arr, f()) ~= nil, (table.find(arr, 1) or 0) - 1)
	local n = table.create(f())
	return #n + #getArr()
end
return {
	optional = optional,
	chained = chained,
	operands = operands,
}
