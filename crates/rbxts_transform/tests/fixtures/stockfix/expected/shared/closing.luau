-- Compiled with roblox-ts v3.0.0
local TS = require(game:GetService("ReplicatedStorage"):WaitForChild("include"):WaitForChild("RuntimeLib"))
-- `finally` in a generator whose loop ends early, and in an async function that is cancelled. roblox-ts left both where
-- they were, so what the `finally` was there for never happened.
local log = {}
local function numbers(name)
	return TS.makeGenerator(function(_yield)
		TS.try(function()
			_yield(1)
			_yield(2)
			_yield(3)
		end, nil, function()
			table.insert(log, `close {name}`)
		end)
	end)
end
local function note(text)
	table.insert(log, text)
	return text
end
-- Runs `callback` and returns what was logged.
local function logged(callback)
	table.clear(log)
	table.insert(log, `{callback()}`)
	return table.clone(log)
end
local function byBreak()
	return logged(function()
		local _iterator = numbers("a")
		local _next = _iterator.next
		while true do
			local _result = _next()
			if _result.done then
				break
			end
			local x = _result.value
			repeat
				if x == 1 then
					break
				end
				table.insert(log, "two")
			until true
			if x == 2 then
				break
			end
		end
		TS.close(_iterator)
		table.insert(log, "after")
	end)
end
local function byReturn()
	local find = function()
		local _iterator = numbers("outer")
		local _next = _iterator.next
		while true do
			local _result = _next()
			if _result.done then
				break
			end
			local x = _result.value
			local _iterator_1 = numbers("inner")
			local _next_1 = _iterator_1.next
			while true do
				local _result_1 = _next_1()
				if _result_1.done then
					break
				end
				local y = _result_1.value
				if y == 2 then
					return TS.close(_iterator, TS.close(_iterator_1, `{x}{y}{note("value")}`))
				end
			end
		end
	end
	return logged(find)
end
local function inTry()
	local find = function()
		local _iterator = numbers("outer")
		local _next = _iterator.next
		while true do
			local _result = _next()
			if _result.done then
				break
			end
			local x = _result.value
			local _exitType, _returns = TS.try(function()
				local _iterator_1 = numbers("inner")
				local _next_1 = _iterator_1.next
				while true do
					local _result_1 = _next_1()
					if _result_1.done then
						break
					end
					local y = _result_1.value
					return TS.TRY_RETURN, table.pack(TS.close(_iterator_1, x + y))
				end
			end, nil, function()
				table.insert(log, "finally")
			end)
			if _exitType then
				return TS.close(_iterator, unpack(_returns, 1, _returns.n))
			end
		end
	end
	local stop = function()
		local _iterator = numbers("loop")
		local _next = _iterator.next
		while true do
			local _result = _next()
			if _result.done then
				break
			end
			local x = _result.value
			local _exitType, _returns = TS.try(function()
				if x == 2 then
					return TS.TRY_BREAK
				end
			end, function() end)
			if _exitType then
				break
			end
		end
		TS.close(_iterator)
	end
	local _array = table.clone(logged(find))
	local _length = #_array
	local _array_1 = logged(stop)
	table.move(_array_1, 1, #_array_1, _length + 1, _array)
	return _array
end
local function tuple()
	local find = function()
		local _iterator = numbers("tuple")
		local _next = _iterator.next
		while true do
			local _result = _next()
			if _result.done then
				break
			end
			local x = _result.value
			return TS.close(_iterator, x, "x")
		end
		return 0, ""
	end
	local x, text = find()
	return { x, text }
end
local function toTheEnd()
	return logged(function()
		local _next = numbers("end").next
		while true do
			local _result = _next()
			if _result.done then
				break
			end
			local x = _result.value
			local read = function()
				return x
			end
			if read() == 1 then
				continue
			end
		end
	end)
end
-- the generator is closed, so there is nothing more in it
local function reused()
	local iterator = numbers("reused")
	local _iterator = iterator
	local _next = _iterator.next
	while true do
		local _result = _next()
		if _result.done then
			break
		end
		local _ = _result.value
		break
	end
	TS.close(_iterator)
	local _array = {}
	local _length = #_array
	local _next_1 = iterator.next
	while true do
		local _result = _next_1()
		if _result.done then
			break
		end
		_length += 1
		_array[_length] = _result.value
	end
	return #_array
end
local function delegated()
	local function outer()
		return TS.makeGenerator(function(_yield)
			TS.try(function()
				TS.try(function()
					TS.yieldAll(_yield, (function()
						return TS.makeGenerator(function(_yield_1)
							_yield_1(0)
							error("failed")
						end)
					end)())
				end, function()
					table.insert(log, "caught")
				end)
				TS.yieldAll(_yield, numbers("inner"))
			end, nil, function()
				table.insert(log, "close outer")
			end)
		end)
	end
	return logged(function()
		local _iterator = outer()
		local _next = _iterator.next
		while true do
			local _result = _next()
			if _result.done then
				break
			end
			local x = _result.value
			if x == 2 then
				break
			end
		end
		TS.close(_iterator)
	end)
end
local function throwing()
	local function failing()
		return TS.makeGenerator(function(_yield)
			TS.try(function()
				_yield(1)
			end, nil, function()
				error({
					code = 3,
				})
			end)
		end)
	end
	local _exitType, _returns = TS.try(function()
		local _iterator = failing()
		local _next = _iterator.next
		while true do
			local _result = _next()
			if _result.done then
				break
			end
			local _ = _result.value
			break
		end
		TS.close(_iterator)
	end, function(e)
		return TS.TRY_RETURN, table.pack(e.code)
	end)
	if _exitType then
		return unpack(_returns, 1, _returns.n)
	end
end
local function cancelled()
	return logged(function()
		local work = TS.async(function()
			TS.try(function()
				TS.await(TS.Promise.delay(1))
			end, function()
				table.insert(log, "caught")
			end, function()
				table.insert(log, "finally")
			end)
		end)
		work():cancel()
	end)
end
return {
	byBreak = byBreak,
	byReturn = byReturn,
	inTry = inTry,
	tuple = tuple,
	toTheEnd = toTheEnd,
	reused = reused,
	delegated = delegated,
	throwing = throwing,
	cancelled = cancelled,
}
