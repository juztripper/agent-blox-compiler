-- Compiled with roblox-ts v3.0.0
local TS = require(game:GetService("ReplicatedStorage"):WaitForChild("include"):WaitForChild("RuntimeLib"))
-- `const f = () => …` is a `local function f`: it has a name in stack traces, and calls itself without a declaration
-- before it.
local function ownName()
	local name = debug.info(1, "n")
	return name
end
local below
local function later()
	return below()
end
function below()
	local name = debug.info(1, "n")
	return name
end
local function names()
	return { ownName(), later() }
end
local function factorial(n)
	return if n <= 1 then 1 else n * factorial(n - 1)
end
local function forms()
	local isOdd
	local function isEven(n)
		return n == 0 or isOdd(n - 1)
	end
	function isOdd(n)
		return n ~= 0 and isEven(n - 1)
	end
	local function cast(n)
		return n + 1
	end
	local function count(n)
		return TS.generator(function()
			if n > 0 then
				coroutine.yield(n)
				local _next = count(n - 1).next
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
	local counted = {}
	for _result in count(3).next do
		if _result.done then
			break
		end
		local n = _result.value
		table.insert(counted, n)
	end
	-- a variable that changes keeps its form
	local changing
	changing = function(n)
		return if n == 0 then 0 else changing(n - 1)
	end
	local before = changing
	changing = function()
		return 9
	end
	local _array = { isEven(4), isOdd(4), cast(1) }
	local _length = #_array
	local _countedLength = #counted
	table.move(counted, 1, _countedLength, _length + 1, _array)
	_length += _countedLength
	_array[_length + 1] = before(2)
	return _array
end
local function perRound()
	local functions = {}
	for _, i in { 1, 2, 3 } do
		local function triple(n)
			if n == nil then
				n = 3
			end
			return if n == 0 then 0 else i + triple(n - 1)
		end
		table.insert(functions, triple)
	end
	-- ▼ ReadonlyArray.map ▼
	local _newValue = table.create(#functions)
	for _k, f in functions do
		_newValue[_k] = f()
	end
	-- ▲ ReadonlyArray.map ▲
	return _newValue
end
return {
	names = names,
	forms = forms,
	perRound = perRound,
	factorial = factorial,
}
