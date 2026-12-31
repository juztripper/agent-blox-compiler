-- Compiled with roblox-ts v3.0.0
local TS = require(game:GetService("ReplicatedStorage"):WaitForChild("include"):WaitForChild("RuntimeLib"))
-- Defaults, destructuring and rest parameters of a generator. roblox-ts evaluated them at the first `next()` instead of
-- at the call, and wrote `{ ... }` into the inner function, where `...` doesn't exist: the module didn't load.
local function list(first, ...)
	local rest = { ... }
	return TS.generator(function()
		coroutine.yield(first)
		for _, x in rest do
			coroutine.yield(x)
		end
		rest = { #rest }
		coroutine.yield(rest[1])
	end)
end
local function rest()
	local _array = {}
	local _length = #_array
	for _result in list(1, 2, 3).next do
		if _result.done then
			break
		end
		_length += 1
		_array[_length] = _result.value
	end
	return _array
end
local function defaults()
	local calls = 0
	local count = function()
		calls += 1
		return calls
	end
	local function numbers(a, b)
		if a == nil then
			a = count()
		end
		if b == nil then
			b = a + 1
		end
		return TS.generator(function()
			coroutine.yield(a)
			coroutine.yield(b)
		end)
	end
	local iterator = numbers()
	calls = 10
	return { iterator.next().value, iterator.next().value, calls }
end
local function destructured()
	local function read(_param)
		local a = _param.a
		local _binding = _param.b
		local c = _binding[1]
		return TS.generator(function()
			coroutine.yield(a)
			coroutine.yield(c)
		end)
	end
	local source = {
		a = 1,
		b = { 2 },
	}
	local iterator = read(source)
	source.a = 10
	source.b[1] = 20
	return { iterator.next().value, iterator.next().value }
end
local Counter
do
	Counter = setmetatable({}, {
		__tostring = function()
			return "Counter"
		end,
	})
	Counter.__index = Counter
	function Counter.new(...)
		local self = setmetatable({}, Counter)
		return self:constructor(...) or self
	end
	function Counter:constructor()
		self.step = 2
	end
	function Counter:count(from, ...)
		if from == nil then
			from = self.step
		end
		local more = { ... }
		return TS.generator(function()
			coroutine.yield(from)
			coroutine.yield(self.step)
			coroutine.yield(#more)
		end)
	end
end
local function method()
	local counter = Counter.new()
	local iterator = counter:count(nil, 7, 8)
	counter.step = 5
	return { iterator.next().value, iterator.next().value, iterator.next().value }
end
-- the default throws at the call, before there is an iterator
local function throwsAtCall()
	local fail = function()
		error("x")
	end
	local function never(a)
		if a == nil then
			a = fail()
		end
		return TS.generator(function()
			coroutine.yield(a)
		end)
	end
	local made = false
	TS.try(function()
		never()
		made = true
	end, function() end)
	return made
end
-- the parameter and the closure in its default are one variable
local function closure()
	local function numbers(a, read)
		if read == nil then
			read = function()
				return a
			end
		end
		return TS.generator(function()
			a += 1
			coroutine.yield(read())
		end)
	end
	local _array = {}
	local _length = #_array
	for _result in numbers(1).next do
		if _result.done then
			break
		end
		_length += 1
		_array[_length] = _result.value
	end
	return _array
end
local function nested()
	local function outer(...)
		local a = { ... }
		return TS.generator(function()
			local inner = function(...)
				local b = { ... }
				return TS.generator(function()
					coroutine.yield(#a)
					coroutine.yield(#b)
				end)
			end
			local _next = inner(1, 2).next
			local _currentInput
			while true do
				local _result = _next(_currentInput)
				if _result.done then
					break
				end
				_currentInput = coroutine.yield(_result.value)
			end
		end)
	end
	local _array = {}
	local _length = #_array
	for _result in outer(1, 2, 3).next do
		if _result.done then
			break
		end
		_length += 1
		_array[_length] = _result.value
	end
	return _array
end
return {
	rest = rest,
	defaults = defaults,
	destructured = destructured,
	method = method,
	throwsAtCall = throwsAtCall,
	closure = closure,
	nested = nested,
}
