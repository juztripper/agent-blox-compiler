-- Compiled with roblox-ts v3.0.0
local TS = require(game:GetService("ReplicatedStorage"):WaitForChild("include"):WaitForChild("RuntimeLib"))
-- A generator whose body waits for the engine (`task.wait`, `InvokeServer`, another promise). roblox-ts took each wait
-- for a `yield`: the loop got `undefined`, and the value came when nobody asked for it.
local function slow()
	return TS.makeGenerator(function(_yield)
		task.wait()
		_yield(1)
		task.wait()
		local received = _yield(2)
		task.wait()
		return `end {received}`
	end)
end
local function loop()
	local values = {}
	local _next = slow().next
	while true do
		local _result = _next()
		if _result.done then
			break
		end
		local x = _result.value
		table.insert(values, x)
	end
	return values
end
local function spread()
	local _array = {}
	local _length = #_array
	local _next = slow().next
	while true do
		local _result = _next()
		if _result.done then
			break
		end
		_length += 1
		_array[_length] = _result.value
	end
	local _next_1 = slow().next
	while true do
		local _result = _next_1()
		if _result.done then
			break
		end
		_length += 1
		_array[_length] = _result.value
	end
	return _array
end
local function byHand()
	local iterator = slow()
	local first = iterator.next()
	local second = iterator.next()
	local third = iterator.next(5)
	local fourth = iterator.next()
	return { first.value, first.done, second.value, third.value, third.done, fourth.value == nil, fourth.done }
end
local function delegated()
	local function outer()
		return TS.makeGenerator(function(_yield)
			local _next = slow().next
			local _currentInput
			while true do
				local _result = _next(_currentInput)
				if _result.done then
					break
				end
				_currentInput = _yield(_result.value)
			end
			task.wait()
			local _next_1 = slow().next
			while true do
				local _result = _next_1()
				if _result.done then
					break
				end
				local x = _result.value
				_yield(x * 10)
			end
		end)
	end
	local _array = {}
	local _length = #_array
	local _next = outer().next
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
local inAsync = TS.async(function()
	local values = {}
	local _next = slow().next
	while true do
		local _result = _next()
		if _result.done then
			break
		end
		local x = _result.value
		table.insert(values, x)
		TS.await(TS.Promise.delay(0))
	end
	return values
end)
local function throwsAfterWait()
	local function failing()
		return TS.makeGenerator(function(_yield)
			_yield(1)
			task.wait()
			error({
				code = 5,
			})
		end)
	end
	local iterator = failing()
	iterator.next()
	local code = 0
	TS.try(function()
		iterator.next()
	end, function(e)
		code = e.code
	end)
	return { code, iterator.next().done }
end
-- a second `next()` can't be answered while the first one waits, or while the body runs
local function reentrant()
	local log = {}
	local iterator = slow()
	task.spawn(function()
		table.insert(log, `first {iterator.next().value}`)
		return #log
	end)
	TS.try(function()
		iterator.next()
	end, function()
		table.insert(log, "refused")
	end)
	while #log < 2 do
		task.wait()
	end
	table.insert(log, `second {iterator.next().value}`)
	local recursive = {}
	recursive.read = (function()
		return TS.makeGenerator(function(_yield)
			TS.try(function()
				recursive.read.next()
			end, function()
				table.insert(log, "refused")
			end)
			_yield(1)
		end)
	end)()
	recursive.read.next()
	return log
end
-- the promise that waited in `next()` is cancelled: the next one to ask gets the value
local function cancelledConsumer()
	local iterator = slow()
	local cancelled = TS.Promise.try(function()
		return iterator.next()
	end)
	cancelled:cancel()
	return { iterator.next().value, iterator.next().value }
end
return {
	loop = loop,
	spread = spread,
	byHand = byHand,
	delegated = delegated,
	inAsync = inAsync,
	throwsAfterWait = throwsAfterWait,
	reentrant = reentrant,
	cancelledConsumer = cancelledConsumer,
}
