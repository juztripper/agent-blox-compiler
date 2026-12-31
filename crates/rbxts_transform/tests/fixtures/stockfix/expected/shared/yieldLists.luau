-- Compiled with roblox-ts v3.0.0
local TS = require(game:GetService("ReplicatedStorage"):WaitForChild("include"):WaitForChild("RuntimeLib"))
-- `yield*` over values that have no `next` in Luau: lists, sets, maps, strings and iterable functions. roblox-ts called
-- that `next` anyway, and for a string literal the file didn't even load.
local function list()
	local function numbers(more)
		return TS.generator(function()
			for _, _value in { 1, 2 } do
				coroutine.yield(_value)
			end
			for _, _value in more do
				coroutine.yield(_value)
			end
		end)
	end
	local _array = {}
	local _length = #_array
	for _result in numbers({ 3 }).next do
		if _result.done then
			break
		end
		_length += 1
		_array[_length] = _result.value
	end
	return _array
end
local function set()
	local function values()
		return TS.generator(function()
			for _v in {
				[4] = true,
			} do
				coroutine.yield(_v)
			end
		end)
	end
	local _array = {}
	local _length = #_array
	for _result in values().next do
		if _result.done then
			break
		end
		_length += 1
		_array[_length] = _result.value
	end
	return _array
end
local function map()
	local function entries()
		return TS.generator(function()
			for _k, _v in {
				a = 1,
			} do
				coroutine.yield({ _k, _v })
			end
		end)
	end
	local _array = {}
	local _length = #_array
	for _result in entries().next do
		if _result.done then
			break
		end
		_length += 1
		_array[_length] = _result.value
	end
	return _array
end
local function characters()
	local function each(text)
		return TS.generator(function()
			for _char in string.gmatch("aé", utf8.charpattern) do
				coroutine.yield(_char)
			end
			for _char in string.gmatch(text, utf8.charpattern) do
				coroutine.yield(_char)
			end
		end)
	end
	local _array = {}
	local _length = #_array
	for _result in each("bc").next do
		if _result.done then
			break
		end
		_length += 1
		_array[_length] = _result.value
	end
	return _array
end
local function iterableFunction()
	local i = 0
	local read = (function()
		local _result
		if i < 3 then
			i += 1
			_result = i
		else
			_result = nil
		end
		return _result
	end)
	local function numbers()
		return TS.generator(function()
			for _result in read do
				coroutine.yield(_result)
			end
		end)
	end
	local _array = {}
	local _length = #_array
	for _result in numbers().next do
		if _result.done then
			break
		end
		_length += 1
		_array[_length] = _result.value
	end
	return _array
end
-- the operand is read once, the list as it is when each value is asked for, and the expression has no value
local function order()
	local log = {}
	local source = { 1, 2 }
	local read = function()
		table.insert(log, "read")
		return source
	end
	local function numbers()
		return TS.generator(function()
			for _, _value in read() do
				coroutine.yield(_value)
			end
			local result = nil
			table.insert(log, tostring(result))
		end)
	end
	for _result in numbers().next do
		if _result.done then
			break
		end
		local x = _result.value
		table.insert(log, `{x}`)
		if x == 2 then
			table.insert(source, 3)
		end
	end
	return log
end
local function branches()
	local function numbers(first)
		return TS.generator(function()
			for _, _value in if first then { 1, 2 } else { 3 } do
				coroutine.yield(_value)
			end
		end)
	end
	local _array = {}
	local _length = #_array
	for _result in numbers(true).next do
		if _result.done then
			break
		end
		_length += 1
		_array[_length] = _result.value
	end
	for _result in numbers(false).next do
		if _result.done then
			break
		end
		_length += 1
		_array[_length] = _result.value
	end
	return _array
end
local function generators()
	local function walk(tree)
		return TS.generator(function()
			coroutine.yield(tree.value)
			for _, child in tree.children do
				local _next = walk(child).next
				local _currentInput
				while true do
					local _result = _next(_currentInput)
					if _result.done then
						break
					end
					_currentInput = coroutine.yield(_result.value)
				end
			end
		end)
	end
	local _array = {}
	local _length = #_array
	for _result in walk({
		value = 1,
		children = { {
			value = 2,
			children = { {
				value = 3,
				children = {},
			} },
		}, {
			value = 4,
			children = {},
		} },
	}).next do
		if _result.done then
			break
		end
		_length += 1
		_array[_length] = _result.value
	end
	return _array
end
-- a parameter of type `Iterable` can only be something with a `next`
local function iterable()
	local function two()
		return TS.generator(function()
			coroutine.yield(1)
			coroutine.yield(2)
		end)
	end
	local function all(values)
		return TS.generator(function()
			local _next = values.next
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
	for _result in all(two()).next do
		if _result.done then
			break
		end
		_length += 1
		_array[_length] = _result.value
	end
	return _array
end
return {
	list = list,
	set = set,
	map = map,
	characters = characters,
	iterableFunction = iterableFunction,
	order = order,
	branches = branches,
	generators = generators,
	iterable = iterable,
}
