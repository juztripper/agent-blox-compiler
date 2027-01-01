-- Compiled from src/shared/optionalChains.ts
-- `a?.b` is `a and a.b`. A receiver that isn't a variable, or that is assigned to in between, is read once into a local.
local function make()
	return {
		count = 1,
		flag = false,
		inner = {
			value = {
				deep = 7,
			},
			list = { 1, 2 },
			get = function()
				return 3
			end,
		},
		callback = function(n)
			return n + 1
		end,
		method = function(self, n)
			return self.count + n
		end,
		optional = function(self, n)
			return self.count * 10 + n
		end,
	}
end
local function values(isThere)
	local item = if isThere then make() else nil
	local _exp = item and item.count or "none"
	local _value = item and item.inner.value
	local _exp_1 = _value and _value.deep or "none"
	local _exp_2 = item and item.inner:get() or "none"
	local _exp_3 = item and item:method(2) or "none"
	local _callback = item and item.callback
	local _exp_4 = _callback and _callback(1) or "none"
	local _optional = item and item.optional
	local _exp_5 = _optional and _optional(item, 3) or "none"
	local _result = item and item.inner.list
	local _exp_6 = _result and _result[2] or "none"
	local _result_1 = item
	if _result_1 then
		local _exp_7 = _result_1.inner.list
		-- ▼ ReadonlyArray.map ▼
		local _newValue = table.create(#_exp_7)
		for _k, value in _exp_7 do
			_newValue[_k] = value * 2
		end
		-- ▲ ReadonlyArray.map ▲
		_result_1 = _newValue[2]
	end
	local _condition = item and item.flag
	return { _exp, _exp_1, _exp_2, _exp_3, _exp_4, _exp_5, _exp_6, _result_1 or "none", if _condition == nil then "none" else _condition }
end
local function statements(isThere)
	local log = {}
	local object = {
		say = function()
			table.insert(log, "say")
			return #log
		end,
		shout = function(self)
			table.insert(log, "shout")
		end,
	}
	local target = if isThere then object else nil
	if target then
		target.say()
	end
	local _shout = target and target.shout
	if _shout then
		_shout(target)
	end
	local _whisper = target and target.whisper
	if _whisper then
		_whisper()
	end
	local _shout_1 = object.shout
	if _shout_1 then
		_shout_1(object)
	end
	local _whisper_1 = object.whisper
	if _whisper_1 then
		_whisper_1()
	end
	local _result = if isThere then log else nil
	if _result then
		-- ▼ Array.push ▼
		table.insert(_result, "a")
		table.insert(_result, "b")
		-- ▲ Array.push ▲
	end
	return table.concat(log, " ")
end
local function conditions(item)
	if item and item:ok() then
		return "ok"
	end
	local _value = item and item.name
	if not (_value ~= "" and _value) then
		return "no name"
	end
	return "named"
end
-- what a `?.` reads stays the same, whatever the rest of the chain does
local function assignedInBetween()
	local count = 0
	local function get()
		count += 1
		return {
			item = {
				count = count,
			},
		}
	end
	local _result = get()
	local _item = _result and _result.item
	local once = { _item and _item.count, count }
	local list = { 1, 2 }
	local function drop()
		list = nil
		return 1
	end
	local _list = list
	local second = _list and _list[drop() + 1]
	local call = function(n)
		return n
	end
	local function clear()
		call = nil
		return 5
	end
	local _call = call
	local called = _call and _call(clear())
	local _length = #once
	local _array = table.move(once, 1, _length, 1, table.create(_length + 4))
	_array[_length + 1] = second
	_array[_length + 2] = list == nil
	_array[_length + 3] = called
	_array[_length + 4] = call == nil
	return _array
end
-- `false` is not `undefined`
local function falseReceiver()
	local function read(value)
		return value and value.v or "none"
	end
	return { read({
		v = 1,
	}), read(nil) }
end
local function tuples(isThere)
	local object = if isThere then {
		pair = function()
			return 1, 2
		end,
	} else nil
	local pair = object and { object.pair() }
	local text = if isThere then "k=v" else nil
	local match = text and { string.match(text, "(%a)=(%a)") }
	return { pair and pair[1] or 0, pair and pair[2] or 0, match and match[2] or "none" }
end
local function shortCircuit()
	local count = 0
	local function key()
		count += 1
		return "value"
	end
	local nothing = nil
	if nothing then
		local _exp = nothing[key()].list
		local _original = count
		count += 1
		table.insert(_exp, _original)
	end
	local value = nothing
	if value then
		local _exp = value[key()].list
		local _original = count
		count += 1
		value = _exp[_original + 1]
	end
	local lastCall = nil
	local _inner = lastCall and lastCall.inner
	local _call = _inner and _inner.call
	local _exp = _call and _call().value
	local _result = lastCall
	if _result then
		local _exp_1 = _result.inner.list
		-- ▼ ReadonlyArray.map ▼
		local _newValue = table.create(#_exp_1)
		for _k, n in _exp_1 do
			_newValue[_k] = n
		end
		-- ▲ ReadonlyArray.map ▲
		_result = _newValue[1]
	end
	local _inner_1 = lastCall and lastCall.inner
	local _call_1 = _inner_1 and _inner_1.call
	local values = { _exp, _result, _call_1 and _call_1().value }
	return { count, value == nil, #values }
end
return {
	values = values,
	statements = statements,
	conditions = conditions,
	assignedInBetween = assignedInBetween,
	falseReceiver = falseReceiver,
	tuples = tuples,
	shortCircuit = shortCircuit,
}
