-- Compiled from src/shared/tryCatch.ts
local TS = require(game:GetService("ReplicatedStorage"):WaitForChild("include"):WaitForChild("RuntimeLib"))
-- `try` without a `finally` is a `pcall`, and its `catch` an `if` after it. What can go wrong: which way out of the block
-- was meant, whether `undefined` was returned or nothing, and names, because the `pcall` declares the variable of the
-- `catch` around the statement.
local function returns(x)
	local _success, _result = pcall(function()
		if x == 0 then
			error(1, 0)
		end
		return x
	end)
	if not _success then
		local e = _result
		return -e
	end
	return _result
end
local function catchGoesOn(x)
	local log = {}
	local function run()
		local _success, _result = pcall(function()
			if x == 0 then
				error(1, 0)
			end
			return x
		end)
		if not _success then
			local e = _result
			table.insert(log, `caught {e}`)
		else
			return _result
		end
		return "end"
	end
	table.insert(log, `{run()}`)
	return log
end
-- every way out of the block and of the `catch`, from inside a loop
local function exits(x)
	local log = {}
	local function run()
		for _, i in { 1, 2, 3, 4, 5, 6, 7 } do
			local _success, _exitType, _returns = pcall(function()
				if i == x then
					return TS.TRY_RETURN, `return {i}`
				end
				if i == 1 then
					return TS.TRY_CONTINUE
				end
				if i == 6 and x > 10 then
					return TS.TRY_BREAK
				end
				if i >= 3 then
					error(i, 0)
				end
			end)
			if not _success then
				local e = _exitType
				if e == x - 10 then
					return `caught {i}`
				end
				if e == 3 then
					continue
				end
				if e == 7 then
					break
				end
			elseif _exitType == TS.TRY_RETURN then
				return _returns
			elseif _exitType == TS.TRY_BREAK then
				break
			elseif _exitType then
				continue
			end
			table.insert(log, `{i}`)
		end
		return "end"
	end
	table.insert(log, run())
	return log
end
local function undefinedOrNothing(x)
	local _success, _exitType, _returns = pcall(function()
		if x then
			return TS.TRY_RETURN, nil
		end
	end)
	if _success and _exitType then
		return _returns
	end
	return "went on"
end
local function inSwitch(x)
	local log = {}
	for _, i in { 1, 2 } do
		local _continue = false
		repeat
			local _fallthrough = false
			if x == 1 then
				local _success, _exitType = pcall(function()
					return TS.TRY_BREAK
				end)
				if _success and _exitType then
					break
				end
				_fallthrough = true
			end
			if _fallthrough or x == 2 then
				local _success = pcall(function()
					never()
				end)
				if not _success then
					break
				end
				_fallthrough = true
			end
			if _fallthrough or x == 3 then
				local _success, _exitType = pcall(function()
					return TS.TRY_CONTINUE
				end)
				if _success and _exitType then
					_continue = true
					break
				end
				_fallthrough = true
			end
			if _fallthrough or x == 4 then
				local _success = pcall(function()
					error(1, 0)
				end)
				if not _success then
					_continue = true
					break
				end
			end
			table.insert(log, "default")
		until true
		if _continue then
			continue
		end
		table.insert(log, `after {i}`)
	end
	return log
end
-- inside `finally` statements, whose blocks are functions, and around them
local function mixed(x)
	local log = {}
	local function run()
		for _, i in { 1, 2 } do
			local _exitType, _returns = TS.try(function()
				local _success, _exitType_1, _returns_1 = pcall(function()
					local _exitType_2, _returns_2 = TS.try(function()
						if x == 1 then
							return TS.TRY_RETURN, "block"
						end
						if x == 2 then
							return TS.TRY_CONTINUE
						end
						if x == 3 then
							return TS.TRY_BREAK
						end
						error(5, 0)
					end, nil, function()
						table.insert(log, "inner")
					end)
					if _exitType_2 == TS.TRY_RETURN then
						return TS.TRY_RETURN, _returns_2
					elseif _exitType_2 then
						return _exitType_2
					end
				end)
				if not _success then
					local e = _exitType_1
					if x == 4 then
						return TS.TRY_RETURN, `catch {e}`
					end
					if x == 5 then
						return TS.TRY_CONTINUE
					end
					if x == 6 then
						return TS.TRY_BREAK
					end
					error(`{i}`)
				elseif _exitType_1 == TS.TRY_RETURN then
					return TS.TRY_RETURN, _returns_1
				elseif _exitType_1 then
					return _exitType_1
				end
			end, nil, function()
				table.insert(log, "outer")
			end)
			if _exitType == TS.TRY_RETURN then
				return _returns
			elseif _exitType == TS.TRY_BREAK then
				break
			elseif _exitType then
				continue
			end
		end
		return "end"
	end
	local _success, _error = pcall(function()
		table.insert(log, run())
	end)
	if not _success then
		local e = _error
		local _exp = string.sub(e, -1)
		table.insert(log, if 0 < #_exp then string.sub(_exp, 1, 1) else nil)
	end
	return log
end
local e = "outer"
local function names()
	local log = {}
	local _success, _error = pcall(function()
		table.insert(log, e)
		error(1, 0)
	end)
	if not _success then
		local e = _error
		local function read()
			return `{e}`
		end
		table.insert(log, read())
	end
	table.insert(log, e)
	local _success_1, _error_1 = pcall(function()
		error(2, 0)
	end)
	if not _success_1 then
		local later = _error_1
		table.insert(log, `{later}`)
	end
	local later = 7
	later += 1
	table.insert(log, `{later}`)
	return log
end
local Named = setmetatable({}, {
	__tostring = function()
		return "Named"
	end,
})
Named.__index = Named
function Named.new()
	local self = setmetatable({}, Named)
	self:constructor()
	return self
end
function Named:constructor()
	self.value = 1
end
function Named:read()
	local _success, _self = pcall(function()
		error(1, 0)
	end)
	if not _success then
		return { self.value, _self, self.value }
	end
end
local function reserved()
	return Named.new():read()
end
-- each closure has the variable of its own iteration, also after the variable was written
local function closures()
	local reads = {}
	for _, i in { 1, 2 } do
		local _success, caught = pcall(function()
			error(i * 10, 0)
		end)
		if not _success then
			table.insert(reads, function()
				return caught
			end)
			caught = caught + 1
		end
	end
	local _success, caught = pcall(function()
		error(3, 0)
	end)
	if not _success then
		table.insert(reads, function()
			return caught
		end)
	end
	-- ▼ ReadonlyArray.map ▼
	local _newValue = table.create(#reads)
	for _k = 1, #reads do
		local read = reads[_k]
		if read == nil then
			continue
		end
		_newValue[_k] = read()
	end
	-- ▲ ReadonlyArray.map ▲
	return _newValue
end
local function patterns()
	local _success, _error = pcall(function()
		error({
			a = 1,
			b = { 2, 3 },
		})
	end)
	if not _success then
		local e = _error
		local a, _b = e.a, e.b
		local first = _b[1]
		return {
			a = a,
			first = first,
		}
	end
end
local function tuple(x)
	local function pair()
		local _success, _result = pcall(function()
			local _exitType, _returns = TS.try(function()
				if x == 0 then
					error(1, 0)
				end
				return TS.TRY_RETURN, table.pack(x, nil, 3)
			end, nil, function()
				x += 1
			end)
			if _exitType then
				return _returns
			end
		end)
		if not _success then
			return -1, "caught"
		end
		return unpack(_result, 1, _result.n)
	end
	local first, second, third = pair()
	return { first, second == nil, third == nil, select("#", pair()) }
end
local function inAsync(x)
	local _success, _result = pcall(function()
		TS.await(TS.Promise.delay(0))
		if x == 1 then
			error(9, 0)
		end
		return TS.await(TS.Promise.resolve(x))
	end)
	if not _success then
		local e = _result
		TS.await(TS.Promise.delay(0))
		return e
	end
	return _result
end
local inAsync = TS.async(inAsync)
local function inGenerator()
	local function numbers()
		return TS.makeGenerator(function(_yield)
			local _success, _error = pcall(function()
				_yield(1)
				task.wait()
				error(2, 0)
			end)
			if not _success then
				local e = _error
				_yield(e)
			end
		end)
	end
	local _array = {}
	local _length = 0
	local _next = numbers().next
	while true do
		local _result = _next()
		if _result.done then
			break
		end
		_length += 1
		_array[_length] = _result.value
	end
	return _array
end
return {
	returns = returns,
	catchGoesOn = catchGoesOn,
	exits = exits,
	undefinedOrNothing = undefinedOrNothing,
	inSwitch = inSwitch,
	mixed = mixed,
	names = names,
	reserved = reserved,
	closures = closures,
	patterns = patterns,
	tuple = tuple,
	inAsync = inAsync,
	inGenerator = inGenerator,
}
