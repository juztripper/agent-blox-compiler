-- Compiled from src/shared/forLoops.ts
local TS = require(game:GetService("ReplicatedStorage"):WaitForChild("include"):WaitForChild("RuntimeLib"))
-- `for` loops that become `while` loops.
local function limit(n)
	return n
end
-- the counter of a loop with a closure over it was overwritten by a variable of the same name at a `continue`
local function shadowedAtContinue()
	local log = {}
	local functions = {}
	do
		local _i = 0
		while _i < limit(4) do
			local i = _i
			table.insert(functions, function()
				return i
			end)
			if i == 1 then
				local i = 99
				table.insert(log, `inner {i}`)
				_i += 1
				continue
			end
			table.insert(log, `{i}`)
			_i += 1
		end
	end
	do
		local _i = 0
		while _i < limit(9) do
			local _i_1 = _i
			table.insert(functions, function()
				return _i_1
			end)
			_i_1 += 1
			if _i_1 == 3 then
				local i = 99
				table.insert(log, `inner {i}`)
				_i = _i_1
				_i += 1
				continue
			end
			table.insert(log, `{_i_1}`)
			_i = _i_1
			_i += 1
		end
	end
	do
		local i = 0
		while i < limit(3) do
			local outer = i
			do
				local i = 7
				i += outer
				table.insert(log, `{i}`)
			end
			i += 1
		end
	end
	do
		local _i = 0
		while _i < limit(2) do
			local i = 5
			table.insert(log, `body {i}`)
			_i += 1
		end
	end
	local _exp = table.concat(log, " ")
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
	return { _exp, table.concat(_newValue, " ") }
end
-- the incrementor uses a name that the body declares
local function shadowedStep()
	local log = {}
	local step = 2
	do
		local i = 0
		local _shouldIncrement = false
		while true do
			if _shouldIncrement then
				i += step
			else
				_shouldIncrement = true
			end
			if not (i < limit(6)) then
				break
			end
			if i == 2 then
				local step = 100
				table.insert(log, step)
				continue
			end
			table.insert(log, i)
		end
	end
	return log
end
-- a function in the initializer that calls itself, or one that is declared after it
local function recursiveInitializer()
	local log = {}
	do
		local depth
		local i = 0
		function depth(n)
			return if n <= 0 then 0 else depth(n - 1) + 1
		end
		while i < limit(1) do
			table.insert(log, depth(3))
			i += 1
		end
	end
	do
		local b
		local i = 0
		local _aCopy = function(n)
			return if n <= 0 then 0 else b(n - 1) + 1
		end
		function b(n)
			return _aCopy(n)
		end
		local _a = _aCopy
		while i < 2 do
			local a = _a
			local _arg0 = a(3)
			local _arg1 = b(2)
			-- ▼ Array.push ▼
			table.insert(log, _arg0)
			table.insert(log, _arg1)
			-- ▲ Array.push ▲
			i += 1
			function _a(n)
				return n * 10
			end
		end
	end
	return log
end
local function closures()
	local own = {}
	local bumps = {}
	do
		local _i = 0
		while _i < limit(8) do
			local i = _i
			table.insert(own, function()
				return i
			end)
			if i == 2 then
				i = 5
				_i = i
				_i += 1
				continue
			end
			table.insert(bumps, function()
				i += 1
				return i
			end)
			_i = i
			_i += 1
		end
	end
	local instances = {}
	do
		local _i = 0
		while _i < limit(2) do
			local i = _i
			local Item = setmetatable({}, {
				__tostring = function()
					return "Item"
				end,
			})
			Item.__index = Item
			function Item.new()
				return setmetatable({
					value = i,
				}, Item)
			end
			table.insert(instances, Item.new())
			_i += 1
		end
	end
	-- ▼ ReadonlyArray.map ▼
	local _newValue = table.create(#bumps)
	local _last = if getmetatable(bumps) == nil then table.maxn(bumps) else math.huge
	for _k, f in bumps do
		if _k > _last then
			continue
		end
		_newValue[_k] = f()
	end
	-- ▲ ReadonlyArray.map ▲
	local _exp = table.concat(_newValue, " ")
	-- ▼ ReadonlyArray.map ▼
	local _newValue_1 = table.create(#own)
	local _last_1 = if getmetatable(own) == nil then table.maxn(own) else math.huge
	for _k, f in own do
		if _k > _last_1 then
			continue
		end
		_newValue_1[_k] = f()
	end
	-- ▲ ReadonlyArray.map ▲
	local _exp_1 = table.concat(_newValue_1, " ")
	-- ▼ ReadonlyArray.map ▼
	local _newValue_2 = table.create(#instances)
	for _k, x in instances do
		_newValue_2[_k] = x.value
	end
	-- ▲ ReadonlyArray.map ▲
	return { _exp, _exp_1, table.concat(_newValue_2, " ") }
end
-- closures in the condition and the incrementor see the variable of the iteration that they start
local function closuresInHead()
	local functions = {}
	local function keep(f)
		table.insert(functions, f)
		return true
	end
	do
		local _i = 0
		local _shouldIncrement = false
		while true do
			local i = _i
			if _shouldIncrement then
				i += 1
			else
				_shouldIncrement = true
			end
			if not (keep(function()
				return i
			end) and i < limit(2)) then
				break
			end
			_i = i
		end
	end
	do
		local _i = 10
		local _shouldIncrement = false
		while true do
			local i = _i
			if _shouldIncrement then
				i += if keep(function()
					return i
				end) then 1 else 0
			else
				_shouldIncrement = true
			end
			if not (i < limit(12)) then
				break
			end
			_i = i
		end
	end
	do
		local _iCopy = 20
		local first = function()
			return _iCopy
		end
		local _i = _iCopy
		while _i < limit(22) do
			local i = _i
			table.insert(functions, first)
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
local function exits(list)
	local log = {}
	do
		local i = 0
		while i < #list do
			local _exp = list[i + 1]
			if _exp == 1 then
				i += 1
				continue
			elseif _exp == 2 then
				table.insert(log, "two")
			end
			local _success, _exitType = pcall(function()
				if list[i + 1] == 3 then
					return TS.TRY_CONTINUE
				end
				if list[i + 1] == 9 then
					return TS.TRY_BREAK
				end
			end)
			if _success then
				if _exitType == TS.TRY_BREAK then
					break
				elseif _exitType then
					i += 1
					continue
				end
			end
			for j = 0, i - 1 do
				if j == 1 then
					continue
				end
				table.insert(log, `{i} {j}`)
			end
			if list[i + 1] == 7 then
				return table.concat(log, ", ")
			end
			i += 1
		end
	end
	return `end {table.concat(log, ", ")}`
end
local function heads()
	local log = {}
	local queue = { 3, 2, 1, 0, 5 }
	do
		local i = 0
		local value
		while true do
			value = queue[i + 1]
			if not (value ~= nil and value > 0) then
				break
			end
			if value == 2 then
				i += 1
				continue
			end
			table.insert(log, value)
			i += 1
		end
	end
	do
		local i = 0
		while true do
			local _original = i
			i += 1
			if not (_original < limit(3)) then
				break
			end
			if i == 2 then
				continue
			end
			table.insert(log, i)
		end
	end
	do
		local i = 0
		local j = #queue - 1
		while i < j do
			table.insert(log, i * 10 + j)
			i += 1
			j -= 1
		end
	end
	do
		local i = 0
		while true do
			if i > 4 then
				break
			end
			table.insert(log, i)
			i += 2
		end
	end
	local outer = 0
	while outer < limit(3) do
		outer += 1
	end
	table.insert(log, outer)
	return table.concat(log, " ")
end
-- loops that count to a bound which stays the same are loops of Luau, which reads the bound once
local function counting(count, half)
	local list = { 5, 6, 7 }
	local size = #list
	local log = {}
	for i = 0, size - 1 do
		table.insert(log, `up {list[i + 1]}`)
	end
	for i = #list - 1, 0, -1 do
		table.insert(log, `down {list[i + 1]}`)
	end
	for i = 0, math.ceil(half) - 1 do
		table.insert(log, `below {i}`)
	end
	do
		local i = count
		while i > math.min(half, 1) do
			table.insert(log, `above {i}`)
			i -= 1
		end
	end
	for i = half, count do
		table.insert(log, `from {i}`)
	end
	for y = 0, size - 2 do
		for x = y + 1, size - 1 do
			table.insert(log, `pair {y} {x}`)
		end
	end
	return table.concat(log, ", ")
end
-- and these are not: the bound changes, or the loop doesn't start at a whole number
local function notCounting(count, half)
	local list = { 5 }
	local log = {}
	local function less()
		count -= 1
		return count
	end
	do
		local i = 0
		while i < #list do
			if i < 2 then
				table.insert(list, i)
			end
			i += 1
		end
	end
	do
		local i = 0
		while i < count do
			table.insert(log, `{i} {less()}`)
			i += 1
		end
	end
	do
		local i = half
		while i < 3 do
			table.insert(log, `half {i}`)
			i += 1
		end
	end
	local _length = #log
	local _array = table.move(log, 1, _length, 1, table.create(_length + 1))
	_array[_length + 1] = table.concat(list, ", ")
	return table.concat(_array, ", ")
end
return {
	shadowedAtContinue = shadowedAtContinue,
	shadowedStep = shadowedStep,
	recursiveInitializer = recursiveInitializer,
	closures = closures,
	closuresInHead = closuresInHead,
	exits = exits,
	heads = heads,
	counting = counting,
	notCounting = notCounting,
}
