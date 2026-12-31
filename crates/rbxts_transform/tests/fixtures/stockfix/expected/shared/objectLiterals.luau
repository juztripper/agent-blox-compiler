-- Compiled with roblox-ts v3.0.0
-- A table stays in one piece when a field needs statements first, unless they could change the fields before it. A key
-- that is written as it is needs no variable. roblox-ts filled the table field by field, through `_object[_left]`.
local function inOnePiece(list, _next)
	local name = "a"
	-- ▼ ReadonlyArray.map ▼
	local _newValue = table.create(#list)
	for _k, value in list do
		_newValue[_k] = value + 1
	end
	-- ▲ ReadonlyArray.map ▲
	return {
		name = name,
		ids = _newValue,
		["a-b"] = _next and _next.id,
		[3] = _next and _next.id or 4,
		nested = {
			id = _next and _next.id,
			last = 5,
		},
	}
end
local function inOrder()
	local log = {}
	local say = function(word)
		table.insert(log, word)
		return word
	end
	local count = 0
	local increment = function()
		count += 1
		return count
	end
	local nothing = nil
	local _object = {
		a = say("a"),
		b = nothing and nothing.id or say("b"),
		before = count,
	}
	local _original = count
	count += 1
	_object.counted = _original
	_object.after = count
	local _exp = { increment() }
	-- ▼ ReadonlyArray.map ▼
	local _newValue = table.create(#_exp)
	for _k, value in _exp do
		_newValue[_k] = value * 10
	end
	-- ▲ ReadonlyArray.map ▲
	_object.list = _newValue
	_object.last = count
	_object.c = say("c")
	local made = _object
	return { table.concat(log, ""), made.before, made.counted, made.after, made.list[1], made.last }
end
local function computedKeys()
	local key = "x"
	local _object = {
		[key] = 1,
	}
	key = "y"
	local _left = key
	_object[_left] = 2
	local _left_1 = `{key}2`
	local _exp = { 3 }
	-- ▼ ReadonlyArray.map ▼
	local _newValue = table.create(#_exp)
	for _k, value in _exp do
		_newValue[_k] = value
	end
	-- ▲ ReadonlyArray.map ▲
	_object[_left_1] = _newValue[1]
	for _k, _v in {
		z = 4,
	} do
		_object[_k] = _v
	end
	_object.z = #{ 5 }
	local made = _object
	return made
end
return {
	inOnePiece = inOnePiece,
	inOrder = inOrder,
	computedKeys = computedKeys,
}
