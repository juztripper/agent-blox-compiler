-- Compiled with roblox-ts v3.0.0
-- `??` is `or` where no value on its left can be `false`, and one check of `??`, `||` or `&&` is an `if` expression.
local nothing = nil
local nan = 0 / 0
local function numbersAndStrings(count, name)
	local from = {
		zero = 0,
	}
	return { count or 1, name or "none", from.zero or 2, from.one or 3, nothing or count or 4, (count or 0) + 1 }
end
local function falseStays()
	local flag = function(value)
		return if value == nil then true else value
	end
	local unknowns = function(value)
		return if value == nil then true else value
	end
	local anything = function(value)
		return if value == nil then true else value
	end
	local some = function(value)
		return if value == nil then true else value
	end
	local generic = function(value, other)
		return if value == nil then other else value
	end
	local rest = function(value)
		return if value == nil then true else value
	end
	local member = function(value, key)
		local _condition = value[key]
		return if _condition == nil then true else _condition
	end
	return { flag(false), unknowns(false), anything(false), some(false), generic(false, true), rest(false), member({
		a = false,
	}, "a") }
end
local function undefinedOnly()
	local flag = function(value)
		return if value == nil then true else value
	end
	local generic = function(value, other)
		return if value == nil then other else value
	end
	return { flag(), flag(true), generic(nil, 5), nothing or false }
end
local function truthiness(name, count)
	local missing = {}
	local _condition = missing.a
	local values = { if name ~= "" and name then name else "none", if count ~= 0 and count == count and count then count else 5, if nan ~= 0 and nan == nan and nan then nan else 6, if _condition ~= "" and _condition then _condition else "missing", if name ~= "" and name then 1 else name, if count ~= 0 and count == count and count then 2 else count }
	local _value = (if name ~= "" and name then name else count)
	local _condition_1 = (if name ~= "" and name then count else name)
	local nested = { (if count ~= 0 and count == count and count then count else 1) + 1, `{if name ~= "" and name then name else "x"}`, not (_value ~= 0 and _value == _value and _value ~= "" and _value), if _condition_1 ~= 0 and _condition_1 == _condition_1 and _condition_1 ~= "" and _condition_1 then _condition_1 else "both" }
	local _array = table.clone(values)
	local _length = #_array
	table.move(nested, 1, #nested, _length + 1, _array)
	return _array
end
local function order()
	local log = {}
	local say = function(word, value)
		table.insert(log, word)
		return value
	end
	local count = 0
	local both = (say("a") or say("b", 0) or say("c")) ~= nil and say("d", 1)
	local _exp = count or 5
	local _original = count
	count += 1
	local _exp_1 = nothing or count
	local _condition = nothing
	if _condition == nil then
		count += 1
		_condition = count
	end
	local before = { _exp, _exp_1, _condition }
	local changing = 1
	local change = function()
		changing += 10
		return changing
	end
	local _left = changing
	local _exp_2 = _left + (nothing or change())
	local _left_1 = changing
	local sums = { _exp_2, _left_1 * (if nothing ~= 0 and nothing == nothing and nothing then nothing else change()) }
	local _array = { table.concat(log, ""), both }
	local _length = #_array
	local _beforeLength = #before
	table.move(before, 1, _beforeLength, _length + 1, _array)
	_length += _beforeLength
	table.move(sums, 1, #sums, _length + 1, _array)
	return _array
end
local function afterLoop(list)
	-- ▼ ReadonlyArray.find ▼
	local _result
	for _, value in list do
		if value > 5 then
			_result = value
			break
		end
	end
	-- ▲ ReadonlyArray.find ▲
	local found = _result or -1
	-- ▼ ReadonlyArray.some ▼
	local _result_1 = false
	for _, value in list do
		if value > 5 then
			_result_1 = true
			break
		end
	end
	-- ▲ ReadonlyArray.some ▲
	local any = _result_1 or "none"
	-- ▼ ReadonlyArray.map ▼
	local _newValue = table.create(#list)
	for _k, value in list do
		_newValue[_k] = value + 1
	end
	-- ▲ ReadonlyArray.map ▲
	local all = #_newValue > 0 and found
	return { found, any, all }
end
return {
	numbersAndStrings = numbersAndStrings,
	falseStays = falseStays,
	undefinedOnly = undefinedOnly,
	truthiness = truthiness,
	order = order,
	afterLoop = afterLoop,
}
