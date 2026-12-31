-- Compiled with roblox-ts v3.0.0
local TS = require(game:GetService("ReplicatedStorage"):WaitForChild("include"):WaitForChild("RuntimeLib"))
-- `undefined` (or a value that may be it) returned by a function that returns a LuaTuple, which TypeScript only accepts
-- with an assertion such as `as never`. roblox-ts unpacked it as a table, so that the call failed.
local pair = function()
	return 1, "a"
end
local function count(f)
	local a, b = f()
	local _condition = a
	if _condition == nil then
		_condition = "none"
	end
	local _condition_1 = b
	if _condition_1 == nil then
		_condition_1 = "none"
	end
	return { select("#", f()), _condition, _condition_1 }
end
local function asserted()
	local nothing = nil
	local helper = function()
		return nil
	end
	return { count(function()
		return nil
	end), count(function()
		return nil
	end), count(function()
		return nil
	end), count(function()
		return nil
	end), count(function()
		if nothing == nil then
			return nil
		end
		return unpack(nothing)
	end), count(function()
		local _value = helper()
		if _value == nil then
			return nil
		end
		return unpack(_value)
	end) }
end
local function voidCall(log)
	local run = function()
		table.insert(log, "ran")
	end
	local f = function()
		local _value = run()
		if _value == nil then
			return nil
		end
		return unpack(_value)
	end
	local a = f()
	local _array = {}
	local _length = #_array
	local _condition = a
	if _condition == nil then
		_condition = "none"
	end
	_array[_length + 1] = _condition
	table.move(log, 1, #log, _length + 2, _array)
	return _array
end
-- known at runtime only: a stored tuple is unpacked, `undefined` is returned
local function optional(stored)
	local looseStored = stored
	return { count(function()
		if stored == nil then
			return nil
		end
		return unpack(stored)
	end), count(function()
		if looseStored == nil then
			return nil
		end
		return unpack(looseStored)
	end), count(function()
		if looseStored == nil then
			return nil
		end
		return unpack(looseStored)
	end), count(function()
		local _condition = looseStored
		if _condition == nil then
			_condition = stored or nil
		end
		if _condition == nil then
			return nil
		end
		return unpack(_condition)
	end) }
end
local function conditional(some)
	return { count(function()
		local _value = if some then { pair() } else nil
		if _value == nil then
			return nil
		end
		return unpack(_value)
	end), count(function()
		local _value = if some then nil else { pair() }
		if _value == nil then
			return nil
		end
		return unpack(_value)
	end), count(function()
		local _value = (some and { pair() }) or nil
		if _value == nil then
			return nil
		end
		return unpack(_value)
	end) }
end
-- a branch that never returns needs no check
local function never(some)
	local f = function()
		return unpack(if some then { pair() } else error("no pair"))
	end
	local ok = pcall(f)
	return ok
end
local function inTry()
	return count(function()
		local _exitType, _returns = TS.try(function()
			return TS.TRY_RETURN, table.pack(nil)
		end, function()
			return TS.TRY_RETURN, table.pack(2, "caught")
		end)
		if _exitType then
			return unpack(_returns, 1, _returns.n)
		end
	end)
end
local function optionalInTry(stored)
	return count(function()
		local _exitType, _returns = TS.try(function()
			if stored == nil then
				return TS.TRY_RETURN, table.pack(nil)
			end
			return TS.TRY_RETURN, table.pack(unpack(stored))
		end, function()
			return TS.TRY_RETURN, table.pack(2, "caught")
		end)
		if _exitType then
			return unpack(_returns, 1, _returns.n)
		end
	end)
end
-- these say that there is a tuple: no check
local function stated(stored)
	return { count(function()
		return unpack(stored)
	end), count(function()
		return unpack(stored)
	end), count(function()
		return pair()
	end), count(function()
		return pair()
	end) }
end
-- how an iterator of several values ends
local function iterator()
	local i = 0
	local read = (function()
		i += 1
		if i > 3 then
			return nil
		end
		return i, `v{i}`
	end)
	local log = {}
	for index, value in read do
		table.insert(log, `{index} {value}`)
	end
	return log
end
-- types that show `undefined`, `void` or `never` where a tuple is: narrowing misses what a closure assigns, and a
-- function that returns a table is a `() => void` too. These are unpacked, as roblox-ts does.
local function hiddenTuple(stored)
	local assigned = function()
		local found = nil
		for _, value in { stored } do
			found = value
		end
		if found == nil then
			return nil
		end
		return unpack(found)
	end
	local callback = function()
		return stored
	end
	local get = function()
		return stored
	end
	return { count(assigned), count(function()
		local _value = callback()
		if _value == nil then
			return nil
		end
		return unpack(_value)
	end), count(function()
		local _value = callback()
		if _value == nil then
			return nil
		end
		return unpack(_value)
	end), count(function()
		local _value = get()
		if _value == nil then
			return nil
		end
		return unpack(_value)
	end) }
end
return {
	asserted = asserted,
	voidCall = voidCall,
	optional = optional,
	conditional = conditional,
	never = never,
	inTry = inTry,
	optionalInTry = optionalInTry,
	stated = stated,
	iterator = iterator,
	hiddenTuple = hiddenTuple,
}
