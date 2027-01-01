-- Compiled from src/shared/constFunctions.ts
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
		return TS.makeGenerator(function(_yield)
			if n > 0 then
				_yield(n)
				TS.yieldAll(_yield, count(n - 1))
			end
		end)
	end
	local counted = {}
	local _next = count(3).next
	while true do
		local _result = _next()
		if _result.done then
			break
		end
		local n = _result.value
		table.insert(counted, n)
	end
	-- a variable that changes keeps its form
	local changing
	function changing(n)
		return if n == 0 then 0 else changing(n - 1)
	end
	local before = changing
	function changing()
		return 9
	end
	local _array = { isEven(4), isOdd(4), cast(1) }
	local _length = #_array
	local _listLength = #counted
	table.move(counted, 1, _listLength, _length + 1, _array)
	_length += _listLength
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
	local _last = if getmetatable(functions) == nil then table.maxn(functions) else math.huge
	for _k, f in functions do
		if _k > _last then
			continue
		end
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
