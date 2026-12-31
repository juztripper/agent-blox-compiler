-- Compiled with roblox-ts v3.0.0
-- A switch whose clauses don't run into each other is an `if … elseif … else`.
local Direction
do
	local _inverse = {}
	Direction = setmetatable({}, {
		__index = _inverse,
	})
	Direction.Up = 0
	_inverse[0] = "Up"
	Direction.Down = 1
	_inverse[1] = "Down"
	Direction.Left = 2
	_inverse[2] = "Left"
end
local function groups(direction)
	if direction == Direction.Up then
		return "up"
	elseif direction == Direction.Down or direction == Direction.Left then
		local text = "down or left"
		return text
	else
		return "none"
	end
end
-- every end of a clause: nothing is left of a `break` that ends it, also inside an `if`
local function ends(kind, flag)
	local log = {}
	for _, round in { 1, 2 } do
		if kind == "break" then
			table.insert(log, "break")
			-- the comment stays
		elseif kind == "if" then
			if flag then
				table.insert(log, "flag")
			else
				table.insert(log, "no flag")
			end
		elseif kind == "continue" then
			if round == 1 then
				continue
			end
		elseif kind == "throw" then
			error("thrown")
		elseif kind == "nothing" then
		else
			table.insert(log, "default")
			if flag then
			end
		end
		table.insert(log, `after {round}`)
	end
	return log
end
-- the default runs when no case matches, wherever it stands
local function defaultFirst(kind)
	if kind == 1 then
		return "one"
	elseif kind == 2 then
		return "two"
	else
		return "other"
	end
end
-- labels run in order, and only until one matches
local function labels(kind)
	local log = {}
	local count = 0
	local test = function(n)
		table.insert(log, `test {n}`)
		return n
	end
	local _exp = kind
	if _exp == test(1) then
		table.insert(log, "one")
	else
		local _original = count
		count += 1
		if _exp == _original then
			table.insert(log, `zero {count}`)
		else
			count += 1
			if _exp == count then
				table.insert(log, `two {count}`)
			else
				table.insert(log, `default {count}`)
			end
		end
	end
	return log
end
local function conditions(n, text)
	if n > 10 and text ~= nil then
		return "both"
	elseif n > 10 or n < 0 then
		return "far"
	else
		local _condition = text
		if _condition == nil then
			_condition = "x"
		end
		if _condition == "x" then
			return "x"
		end
	end
	return "none"
end
-- a clause changes the operand, and a variable and a function are shared between clauses
local function shared(kind)
	local log = {}
	do
		local text
		local function describe()
			return `{text} {kind}`
		end
		if kind == 1 then
			kind = 2
			text = "one"
			table.insert(log, describe())
		elseif kind == 2 then
			text = "two"
			table.insert(log, describe())
		elseif kind == 3 then
			table.insert(log, "three")
		end
	end
	return log
end
-- these keep the block that a `break` can leave
local function kept(kind, flag)
	local log = {}
	repeat
		if kind == 1 then
			if flag then
				break
			end
			table.insert(log, "one")
			break
		end
		if kind == 2 then
			table.insert(log, "two")
		end
	until true
	repeat
		local _fallthrough = false
		if kind == 1 then
			table.insert(log, "falls")
			_fallthrough = true
		end
		if _fallthrough or kind == 2 then
			table.insert(log, "through")
		end
	until true
	return log
end
return {
	groups = groups,
	ends = ends,
	defaultFirst = defaultFirst,
	labels = labels,
	conditions = conditions,
	shared = shared,
	kept = kept,
}
