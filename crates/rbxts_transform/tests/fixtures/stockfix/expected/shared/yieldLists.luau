-- Compiled from src/shared/yieldLists.ts
local TS = require(game:GetService("ReplicatedStorage"):WaitForChild("include"):WaitForChild("RuntimeLib"))
-- `yield*` over values that have no `next` in Luau: lists, sets, maps, strings and iterable functions. roblox-ts called
-- that `next` anyway, and for a string literal the file didn't even load.
local function list()
	local function numbers(more)
		return TS.makeGenerator(function(_yield)
			for _, _value in { 1, 2 } do
				_yield(_value)
			end
			for _, _value in more do
				_yield(_value)
			end
		end)
	end
	local _array = {}
	local _length = 0
	local _next = numbers({ 3 }).next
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
local function set()
	local function values()
		return TS.makeGenerator(function(_yield)
			for _v in {
				[4] = true,
			} do
				_yield(_v)
			end
		end)
	end
	local _array = {}
	local _length = 0
	local _next = values().next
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
local function map()
	local function entries()
		return TS.makeGenerator(function(_yield)
			for _k, _v in {
				a = 1,
			} do
				_yield({ _k, _v })
			end
		end)
	end
	local _array = {}
	local _length = 0
	local _next = entries().next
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
local function characters()
	local function each(text)
		return TS.makeGenerator(function(_yield)
			for _char in string.gmatch("aé", utf8.charpattern) do
				_yield(_char)
			end
			for _char in string.gmatch(text, utf8.charpattern) do
				_yield(_char)
			end
		end)
	end
	local _array = {}
	local _length = 0
	local _next = each("bc").next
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
local function iterableFunction()
	local i = 0
	local function read()
		local _result
		if i < 3 then
			i += 1
			_result = i
		else
			_result = nil
		end
		return _result
	end
	local function numbers()
		return TS.makeGenerator(function(_yield)
			for _result in read do
				_yield(_result)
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
-- the operand is read once, the list as it is when each value is asked for, and the expression has no value
local function order()
	local log = {}
	local source = { 1, 2 }
	local function read()
		table.insert(log, "read")
		return source
	end
	local function numbers()
		return TS.makeGenerator(function(_yield)
			for _, _value in read() do
				_yield(_value)
			end
			local result = nil
			table.insert(log, tostring(result))
		end)
	end
	local _next = numbers().next
	while true do
		local _result = _next()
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
		return TS.makeGenerator(function(_yield)
			for _, _value in if first then { 1, 2 } else { 3 } do
				_yield(_value)
			end
		end)
	end
	local _array = {}
	local _length = 0
	local _next = numbers(true).next
	while true do
		local _result = _next()
		if _result.done then
			break
		end
		_length += 1
		_array[_length] = _result.value
	end
	local _next_1 = numbers(false).next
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
local function generators()
	local function walk(tree)
		return TS.makeGenerator(function(_yield)
			_yield(tree.value)
			for _, child in tree.children do
				TS.yieldAll(_yield, walk(child))
			end
		end)
	end
	local _array = {}
	local _length = 0
	local _next = walk({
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
	}).next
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
-- a parameter of type `Iterable` can only be something with a `next`
local function iterable()
	local function two()
		return TS.makeGenerator(function(_yield)
			_yield(1)
			_yield(2)
		end)
	end
	local function all(values)
		return TS.makeGenerator(function(_yield)
			TS.yieldAll(_yield, values)
		end)
	end
	local _array = {}
	local _length = 0
	local _next = all(two()).next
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
-- `next()` without a value gives the `yield` the value `undefined`, not nothing, which `tostring` and others refuse
local function nothingSent()
	local log = {}
	local function numbers()
		return TS.makeGenerator(function(_yield)
			table.insert(log, tostring(_yield(1)))
			table.insert(log, tostring(_yield(2)))
		end)
	end
	local _next = numbers().next
	while true do
		local _result = _next()
		if _result.done then
			break
		end
		local x = _result.value
		table.insert(log, `{x}`)
	end
	local byHand = numbers()
	byHand.next()
	byHand.next("sent")
	byHand.next()
	return log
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
	nothingSent = nothingSent,
}
