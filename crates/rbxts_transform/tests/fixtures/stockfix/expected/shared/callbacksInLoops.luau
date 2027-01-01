-- Compiled from src/shared/callbacksInLoops.ts
-- Callbacks of list methods and the loops around them. The methods call them at once and don't keep them.
-- a counter that only such callbacks use needs no copy for each round
local function countersInCallbacks(list)
	local log = {}
	do
		local i = 0
		while i < #list do
			-- ▼ ReadonlyArray.filter ▼
			local after = {}
			local _length = 0
			for _k, _v in list do
				local index = _k - 1
				if index > i then
					_length += 1
					after[_length] = _v
				end
			end
			-- ▲ ReadonlyArray.filter ▲
			-- ▼ ReadonlyArray.some ▼
			local _result = false
			for _, x in list do
				if x == i then
					_result = true
					break
				end
			end
			-- ▲ ReadonlyArray.some ▲
			if _result then
				i += 1
				continue
			end
			-- ▼ ReadonlyArray.reduce ▼
			local _result_1 = 0
			for _i = 1, #after do
				local x = after[_i]
				_result_1 += x * i
			end
			-- ▲ ReadonlyArray.reduce ▲
			local _exp = table.move(after, 1, #after, 1, {})
			table.sort(_exp, function(a, b)
				return a * i < b * i
			end)
			table.insert(log, `{i} {_result_1} {#_exp}`)
			i += 1
		end
	end
	do
		local i = 0
		while true do
			-- ▼ ReadonlyArray.some ▼
			local _result = false
			for _, x in list do
				if x > i then
					_result = true
					break
				end
			end
			-- ▲ ReadonlyArray.some ▲
			if not _result then
				break
			end
			table.insert(log, `{i}`)
			i += 1
		end
	end
	return table.concat(log, ", ")
end
local function counterWrittenInCallback(list)
	local rounds = 0
	do
		local i = 0
		while true do
			local _left = i
			if not (_left < 10 + #list) then
				break
			end
			for _, x in list do
				i += x
			end
			rounds += 1
			i += 1
		end
	end
	return rounds
end
-- a function that a callback makes keeps the counter of its round, and so do async callbacks and other methods
local function keptByFunctions(list)
	local functions = {}
	local bus = {
		forEach = function(self, callback)
			table.insert(functions, callback)
		end,
	}
	do
		local _i = 0
		while _i < #list do
			local i = _i
			local _last = if getmetatable(list) == nil then table.maxn(list) else math.huge
			for _k, x in list do
				if _k > _last then
					continue
				end
				if x > i then
					table.insert(functions, function()
						return x * 10 + i
					end)
				end
			end
			_i += 1
		end
	end
	do
		local _i = 0
		while _i < #list do
			local i = _i
			bus:forEach(function()
				return i
			end)
			_i += 1
		end
	end
	-- ▼ ReadonlyArray.map ▼
	local _newValue = table.create(#functions)
	local _last = if getmetatable(functions) == nil then table.maxn(functions) else math.huge
	for _k, f in functions do
		if _k > _last then
			continue
		end
		_newValue[_k] = f()
	end
	-- ▲ ReadonlyArray.map ▲
	return table.concat(_newValue, " ")
end
-- nobody takes what the callback of `forEach` gives, so it is a statement: `if x > 1 then table.insert(log, x) end`
local function unusedResults(list)
	local log = {}
	local box = {
		items = {},
		add = function(x)
			table.insert(log, x)
			return #log
		end,
	}
	local seen = {}
	local total = 0
	local _last = if getmetatable(list) == nil then table.maxn(list) else math.huge
	for _k, x in list do
		if _k > _last then
			continue
		end
		if x > 1 then
			table.insert(log, x)
		end
	end
	local _last_1 = if getmetatable(list) == nil then table.maxn(list) else math.huge
	for _k, x in list do
		if _k > _last_1 then
			continue
		end
		if not (x > 2) then
			table.insert(box.items, x)
		end
	end
	local _last_2 = if getmetatable(list) == nil then table.maxn(list) else math.huge
	for _k, x in list do
		if _k > _last_2 then
			continue
		end
		if x > 1 then
			total += x
		else
			table.insert(log, -x)
		end
	end
	for _, _v in list do
		total += 1
	end
	for _, x in list do
		if seen[x] == nil then
			seen[x] = true
		end
	end
	local _last_3 = if getmetatable(list) == nil then table.maxn(list) else math.huge
	for _k, x in list do
		if _k > _last_3 then
			continue
		end
		local _add = box.add
		if _add then
			_add(x * 100)
		end
	end
	local _last_4 = if getmetatable(list) == nil then table.maxn(list) else math.huge
	for _k, x in list do
		if _k > _last_4 then
			continue
		end
		seen[x] = nil
		-- ▼ ReadonlySet.size ▼
		local _size = 0
		for _ in seen do
			_size += 1
		end
		-- ▲ ReadonlySet.size ▲
		table.insert(log, _size)
	end
	for key, value in {
		a = 1,
	} do
		if key == "a" then
			table.insert(log, value)
		end
	end
	local _exp = table.concat(log, " ")
	local _exp_1 = table.concat(box.items, " ")
	local _exp_2 = total
	-- ▼ ReadonlySet.size ▼
	local _size = 0
	for _ in seen do
		_size += 1
	end
	-- ▲ ReadonlySet.size ▲
	return { _exp, _exp_1, _exp_2, _size }
end
-- the callback of another method with that name can return something that counts
local function usedResults()
	local Bag = setmetatable({}, {
		__tostring = function()
			return "Bag"
		end,
	})
	Bag.__index = Bag
	function Bag.new()
		return setmetatable({
			items = { 1, 2, 3, 4 },
		}, Bag)
	end
	function Bag:forEach(callback)
		for _, item in self.items do
			if callback(item) == false then
				return item
			end
		end
		return 0
	end
	local log = {}
	return { Bag.new():forEach(function(x)
		local _condition = x < 3
		if _condition then
			table.insert(log, x)
			_condition = #log
		end
		return _condition
	end), Bag.new():forEach(function(x)
		table.insert(log, x)
		return #log
	end), table.concat(log, " ") }
end
-- comparisons are as short behind an assertion
local function assertedComparisons(list, seen)
	local _exp = table.find(list, 2) ~= nil
	-- ▼ ReadonlySet.size ▼
	local _size = 0
	for _ in seen do
		_size += 1
		break
	end
	-- ▲ ReadonlySet.size ▲
	return { _exp, _size > 0, table.find(list, 2) or 0 }
end
return {
	countersInCallbacks = countersInCallbacks,
	counterWrittenInCallback = counterWrittenInCallback,
	keptByFunctions = keptByFunctions,
	unusedResults = unusedResults,
	usedResults = usedResults,
	assertedComparisons = assertedComparisons,
}
