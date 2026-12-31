-- Compiled with roblox-ts v3.0.0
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
	for _k, f in functions do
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
		depth = function(n)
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
		b = function(n)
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
			local _original = i
			i += 1
			_a = function(n)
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
			local Item
			do
				Item = setmetatable({}, {
					__tostring = function()
						return "Item"
					end,
				})
				Item.__index = Item
				function Item.new(...)
					local self = setmetatable({}, Item)
					return self:constructor(...) or self
				end
				function Item:constructor()
					self.value = i
				end
			end
			table.insert(instances, Item.new())
			_i += 1
		end
	end
	-- ▼ ReadonlyArray.map ▼
	local _newValue = table.create(#bumps)
	for _k, f in bumps do
		_newValue[_k] = f()
	end
	-- ▲ ReadonlyArray.map ▲
	local _exp = table.concat(_newValue, " ")
	-- ▼ ReadonlyArray.map ▼
	local _newValue_1 = table.create(#own)
	for _k, f in own do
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
	local keep = function(f)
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
	for _k, f in functions do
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
			local _continue = false
			repeat
				if _exp == 1 then
					_continue = true
					break
				end
				if _exp == 2 then
					table.insert(log, "two")
				end
			until true
			if _continue then
				i += 1
				continue
			end
			local _exitType, _returns = TS.try(function()
				if list[i + 1] == 3 then
					return TS.TRY_CONTINUE
				end
				if list[i + 1] == 9 then
					return TS.TRY_BREAK
				end
			end, function() end)
			if _exitType == TS.TRY_BREAK then
				break
			elseif _exitType then
				i += 1
				continue
			end
			do
				local j = 0
				while j < i do
					if j == 1 then
						j += 1
						continue
					end
					table.insert(log, `{i} {j}`)
					j += 1
				end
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
			local _condition = value ~= nil
			if _condition then
				_condition = value > 0
			end
			if not _condition then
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
			local _original = i
			i += 1
			local _original_1 = j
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
return {
	shadowedAtContinue = shadowedAtContinue,
	shadowedStep = shadowedStep,
	recursiveInitializer = recursiveInitializer,
	closures = closures,
	closuresInHead = closuresInHead,
	exits = exits,
	heads = heads,
}
