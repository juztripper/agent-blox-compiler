-- Compiled with roblox-ts v3.0.0
local TS = require(game:GetService("ReplicatedStorage"):WaitForChild("include"):WaitForChild("RuntimeLib"))
-- `continue` in a do/while jumped over the statements that the condition needs: the first loop never ended, and a
-- script with the second one didn't load.
local function counter()
	local log = {}
	local i = 0
	local rounds = 0
	local _shouldCheck = false
	while true do
		if _shouldCheck then
			i += 1
			if not (i < 5) then
				break
			end
		else
			_shouldCheck = true
		end
		rounds += 1
		if rounds > 20 then
			break
		end
		if i == 2 then
			continue
		end
		table.insert(log, i)
	end
	return { log, i }
end
local function temporaries()
	local log = {}
	local i = 0
	local _shouldCheck = false
	while true do
		if _shouldCheck then
			local _original = i
			i += 1
			local _condition = _original < 3
			if _condition then
				_condition = i ~= 100
			end
			if not _condition then
				break
			end
		else
			_shouldCheck = true
		end
		local i2 = i
		if i2 == 1 then
			continue
		end
		table.insert(log, i2)
	end
	return { log, i }
end
local function negated()
	local queue = { 1, 2, 3, 4 }
	local log = {}
	local value
	repeat
		do
			value = table.remove(queue, 1)
			if value == 2 then
				continue
			end
			local _condition = value
			if _condition == nil then
				_condition = 0
			end
			table.insert(log, _condition)
		end
	until (table.remove(queue, 1) == nil or #queue == 0)
	return log
end
-- through a switch and a try statement, with a loop inside that has its own `continue`
local function nested()
	local log = {}
	local i = 0
	local _shouldCheck = false
	while true do
		if _shouldCheck then
			i += 1
			if not (i < 5) then
				break
			end
		else
			_shouldCheck = true
		end
		local _continue = false
		repeat
			if i == 1 then
				_continue = true
				break
			end
			if i == 2 then
				table.insert(log, "two")
			end
		until true
		if _continue then
			continue
		end
		local _exitType, _returns = TS.try(function()
			if i == 3 then
				return TS.TRY_CONTINUE
			end
			table.insert(log, `try {i}`)
		end, nil, function()
			table.insert(log, `finally {i}`)
		end)
		if _exitType then
			continue
		end
		for _, j in { 0, 1 } do
			if j == 0 then
				continue
			end
			table.insert(log, `{i} {j}`)
		end
	end
	return log
end
local function closures()
	local functions = {}
	local i = 0
	local _shouldCheck = false
	while true do
		if _shouldCheck then
			i += 1
			if not (i < 3) then
				break
			end
		else
			_shouldCheck = true
		end
		local own = i * 10
		table.insert(functions, function()
			return own
		end)
		if i == 1 then
			continue
		end
		table.insert(functions, function()
			return own + 1
		end)
	end
	-- ▼ ReadonlyArray.map ▼
	local _newValue = table.create(#functions)
	for _k, f in functions do
		_newValue[_k] = f()
	end
	-- ▲ ReadonlyArray.map ▲
	return _newValue
end
-- only the inner loop is continued: the outer keeps its form
local function innerOnly()
	local log = {}
	local i = 0
	repeat
		do
			for _, j in { 0, 1 } do
				if j == 0 then
					continue
				end
				table.insert(log, i + j)
			end
		end
		i += 1
	until not (i < 3)
	return log
end
return {
	counter = counter,
	temporaries = temporaries,
	negated = negated,
	nested = nested,
	closures = closures,
	innerOnly = innerOnly,
}
