-- Compiled from src/shared/shorterComparisons.ts
-- Comparisons that Luau has a shorter form for: `not (a == b)`, `size()` with 0, `indexOf` with -1.
local function sizes(map, set)
	-- ▼ ReadonlyMap.size ▼
	local _size = 0
	for _ in map do
		_size += 1
		break
	end
	-- ▲ ReadonlyMap.size ▲
	-- ▼ ReadonlyMap.size ▼
	local _size_1 = 0
	for _ in map do
		_size_1 += 1
		break
	end
	-- ▲ ReadonlyMap.size ▲
	-- ▼ ReadonlySet.size ▼
	local _size_2 = 0
	for _ in set do
		_size_2 += 1
		break
	end
	-- ▲ ReadonlySet.size ▲
	-- ▼ ReadonlySet.size ▼
	local _size_3 = 0
	for _ in set do
		_size_3 += 1
		break
	end
	-- ▲ ReadonlySet.size ▲
	-- ▼ ReadonlySet.size ▼
	local _size_4 = 0
	for _ in set do
		_size_4 += 1
		break
	end
	-- ▲ ReadonlySet.size ▲
	-- ▼ ReadonlyMap.size ▼
	local _size_5 = 0
	for _ in map do
		_size_5 += 1
	end
	-- ▲ ReadonlyMap.size ▲
	-- ▼ ReadonlyMap.size ▼
	local _size_6 = 0
	for _ in map do
		_size_6 += 1
	end
	-- ▲ ReadonlyMap.size ▲
	return { _size > 0, _size_1 == 0, 0 ~= _size_2, _size_3 < 1, not (_size_4 >= 1), _size_5 > 1, 0 > _size_6 }
end
local function positions(list, value)
	return { table.find(list, value) ~= nil, table.find(list, value) == nil, table.find(list, value) ~= nil, table.find(list, value) ~= nil, (table.find(list, value) or 0) - 1 > 0 }
end
local function sums(list, value)
	return { table.find(list, value) or 0, (table.find(list, value) or 0) - 2, (table.find(list, value) or 0) + 2, (table.find(list, value) or 0) - 1 + 0.5 }
end
-- `not (a < b)` is not `a >= b`: nothing compares with NaN
local function opposites(map, list, nan)
	return { map.a == nil, #list ~= 0, table.find(list, 3) == nil, nan ~= nan, nan == nan, not (nan < 1), not (nan >= 1) }
end
local function drain(map)
	local steps = 0
	while true do
		-- ▼ ReadonlyMap.size ▼
		local _size = 0
		for _ in map do
			_size += 1
			break
		end
		-- ▲ ReadonlyMap.size ▲
		if not (_size > 0) then
			break
		end
		for key in map do
			map[key] = nil
			break
		end
		steps += 1
	end
	return steps
end
local function predicates(list)
	local function isLarge(value)
		if value > 1 then
			return true
		end
	end
	local function unsure(value)
		return if value > 1 then 1 else nil
	end
	-- ▼ ReadonlyArray.filter ▼
	local _count = 0
	for _k, _v in list do
		if isLarge(_v, _k - 1, list) then
			_count += 1
		end
	end
	-- ▲ ReadonlyArray.filter ▲
	-- ▼ ReadonlyArray.find ▼
	local _result
	for _i, _v in list do
		if isLarge(_v, _i - 1, list) then
			_result = _v
			break
		end
	end
	-- ▲ ReadonlyArray.find ▲
	-- ▼ ReadonlyArray.findIndex ▼
	local _result_1 = -1
	for _i, _v in list do
		if isLarge(_v, _i - 1, list) then
			_result_1 = _i - 1
			break
		end
	end
	-- ▲ ReadonlyArray.findIndex ▲
	-- ▼ ReadonlyArray.filter ▼
	local _count_1 = 0
	for _k, _v in list do
		if unsure(_v, _k - 1, list) == true then
			_count_1 += 1
		end
	end
	-- ▲ ReadonlyArray.filter ▲
	-- ▼ ReadonlyArray.filter ▼
	local _count_2 = 0
	for _, value in list do
		if value == true then
			_count_2 += 1
		end
	end
	-- ▲ ReadonlyArray.filter ▲
	-- ▼ ReadonlyArray.every ▼
	local _result_2 = true
	for _, value in list do
		if value ~= 1 then
			_result_2 = false
			break
		end
	end
	-- ▲ ReadonlyArray.every ▲
	return { _count, _result, _result_1, _count_1, _count_2, _result_2 }
end
return {
	sizes = sizes,
	positions = positions,
	sums = sums,
	opposites = opposites,
	drain = drain,
	predicates = predicates,
}
