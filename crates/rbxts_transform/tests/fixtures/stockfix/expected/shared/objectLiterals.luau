-- Compiled from src/shared/objectLiterals.ts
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
	local function say(word)
		table.insert(log, word)
		return word
	end
	local count = 0
	local function increment()
		count += 1
		return count
	end
	local nothing = nil
	local made = {
		a = say("a"),
		b = nothing and nothing.id or say("b"),
		before = count,
	}
	local _original = count
	count += 1
	made.counted = _original
	made.after = count
	local _exp = { increment() }
	-- ▼ ReadonlyArray.map ▼
	local _newValue = table.create(#_exp)
	for _k, value in _exp do
		_newValue[_k] = value * 10
	end
	-- ▲ ReadonlyArray.map ▲
	made.list = _newValue
	made.last = count
	made.c = say("c")
	return { table.concat(log, ""), made.before, made.counted, made.after, made.list[1], made.last }
end
local function computedKeys()
	local key = "x"
	local made = {
		[key] = 1,
	}
	key = "y"
	local _left = key
	made[_left] = 2
	local _left_1 = `{key}2`
	local _exp = { 3 }
	-- ▼ ReadonlyArray.map ▼
	local _newValue = table.create(#_exp)
	for _k, value in _exp do
		_newValue[_k] = value
	end
	-- ▲ ReadonlyArray.map ▲
	made[_left_1] = _newValue[1]
	for _k, _v in {
		z = 4,
	} do
		made[_k] = _v
	end
	made.z = #{ 5 }
	return made
end
return {
	inOnePiece = inOnePiece,
	inOrder = inOrder,
	computedKeys = computedKeys,
}
