-- Compiled from src/shared/drafts.ts
-- The draft of an immutable state (immut, deep-charm) is an empty table with a metatable: its values come from `__iter`,
-- `__len` and `__index`. What asks the table itself, such as `table.maxn` and `next`, says that there are none.
local function draftOf(state)
	local metatable = {
		__index = state,
		__len = function()
			return #state
		end,
		__iter = function()
			return next, state
		end,
	}
	return setmetatable({}, metatable)
end
local function halve(line)
	local _result = line.price / 2
	line.price = _result
	return _result
end
local listeners = {}
local function tell(price)
	for listener in listeners do
		listener(price)
	end
	return price
end
local function lists()
	local lines = draftOf({ {
		price = 100,
	}, {
		price = 50,
	} })
	local told = 0
	listeners[function(price)
		told += price
		return told
	end] = true
	local _last = if getmetatable(lines) == nil then table.maxn(lines) else math.huge
	for _k, line in lines do
		if _k > _last then
			continue
		end
		tell(line.price)
	end
	for _k, _v in lines do
		halve(_v, _k - 1, lines)
	end
	local _exp = told
	-- ▼ ReadonlyArray.map ▼
	local _newValue = table.create(#lines)
	local _last_1 = if getmetatable(lines) == nil then table.maxn(lines) else math.huge
	for _k, line in lines do
		if _k > _last_1 then
			continue
		end
		_newValue[_k] = tell(line.price)
	end
	-- ▲ ReadonlyArray.map ▲
	-- ▼ ReadonlyArray.filter ▼
	local _count = 0
	local _last_2 = if getmetatable(lines) == nil then table.maxn(lines) else math.huge
	for _k, line in lines do
		if _k > _last_2 then
			continue
		end
		if tell(line.price) > 30 then
			_count += 1
		end
	end
	-- ▲ ReadonlyArray.filter ▲
	-- ▼ ReadonlyArray.some ▼
	local _result = false
	local _last_3 = if getmetatable(lines) == nil then table.maxn(lines) else math.huge
	for _k, line in lines do
		if _k > _last_3 then
			continue
		end
		if tell(line.price) > 30 then
			_result = true
			break
		end
	end
	-- ▲ ReadonlyArray.some ▲
	-- ▼ ReadonlyArray.every ▼
	local _result_1 = true
	local _last_4 = if getmetatable(lines) == nil then table.maxn(lines) else math.huge
	for _k, line in lines do
		if _k > _last_4 then
			continue
		end
		if not (tell(line.price) > 30) then
			_result_1 = false
			break
		end
	end
	-- ▲ ReadonlyArray.every ▲
	-- ▼ ReadonlyArray.findIndex ▼
	local _result_2 = -1
	local _last_5 = if getmetatable(lines) == nil then table.maxn(lines) else math.huge
	for _i, line in lines do
		if _i > _last_5 then
			continue
		end
		if tell(line.price) == 25 then
			_result_2 = _i - 1
			break
		end
	end
	-- ▲ ReadonlyArray.findIndex ▲
	local _set = {}
	local _last_6 = if getmetatable(lines) == nil then table.maxn(lines) else math.huge
	for _k, line in lines do
		if _k > _last_6 then
			continue
		end
		local _value = tell(line.price)
		if _value ~= nil then
			_set[_value] = true
		end
	end
	local _exp_1 = _set[25] ~= nil
	local _map = {}
	local _last_7 = if getmetatable(lines) == nil then table.maxn(lines) else math.huge
	for _k, line in lines do
		if _k > _last_7 then
			continue
		end
		_map[tell(line.price)] = true
	end
	return { _exp, _newValue, _count, _result, _result_1, _result_2, _exp_1, _map[50] ~= nil }
end
local function sizes()
	local players = draftOf({
		ann = 1,
	})
	local nobody = draftOf({})
	-- ▼ ReadonlyMap.size ▼
	local _size = 0
	for _ in players do
		_size += 1
		break
	end
	-- ▲ ReadonlyMap.size ▲
	-- ▼ ReadonlyMap.size ▼
	local _size_1 = 0
	for _ in players do
		_size_1 += 1
		break
	end
	-- ▲ ReadonlyMap.size ▲
	-- ▼ ReadonlyMap.size ▼
	local _size_2 = 0
	for _ in players do
		_size_2 += 1
		break
	end
	-- ▲ ReadonlyMap.size ▲
	-- ▼ ReadonlySet.size ▼
	local _size_3 = 0
	for _ in nobody do
		_size_3 += 1
		break
	end
	-- ▲ ReadonlySet.size ▲
	-- ▼ ReadonlySet.size ▼
	local _size_4 = 0
	for _ in nobody do
		_size_4 += 1
		break
	end
	-- ▲ ReadonlySet.size ▲
	local answers = { _size > 0, _size_1 == 0, 1 > _size_2, _size_3 ~= 0, _size_4 < 1 }
	-- ▼ ReadonlyMap.size ▼
	local _size_5 = 0
	for _ in players do
		_size_5 += 1
		break
	end
	-- ▲ ReadonlyMap.size ▲
	local _condition = _size_5 > 0
	if _condition then
		-- ▼ ReadonlySet.size ▼
		local _size_6 = 0
		for _ in nobody do
			_size_6 += 1
			break
		end
		-- ▲ ReadonlySet.size ▲
		_condition = _size_6 == 0
	end
	if _condition then
		table.insert(answers, true)
	end
	return answers
end
return {
	lists = lists,
	sizes = sizes,
}
