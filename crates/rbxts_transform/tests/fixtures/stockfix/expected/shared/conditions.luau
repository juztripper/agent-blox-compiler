-- Compiled with roblox-ts v3.0.0
-- Where only the truth matters, each operand of `&&`, `||` and `!` has the checks that its type needs.
local function truth(count, name, flag)
	local seen = ""
	local see = function(letter)
		seen ..= letter
	end
	if count ~= 0 and count == count and count and name ~= "" and name then
		see("a")
	end
	if count ~= 0 and count == count and count or name ~= "" and name then
		see("b")
	end
	if not (count ~= 0 and count == count and count) then
		see("c")
	end
	if not (count ~= 0 and count == count and count and flag) then
		see("d")
	end
	if (count ~= 0 and count == count and count or flag) and name ~= "" and name then
		see("e")
	end
	if count ~= 0 and count == count and count or flag and name ~= "" and name then
		see("f")
	end
	if not (count ~= 0 and count == count and count) or not (name ~= "" and name) then
		see("g")
	end
	if count ~= 0 and count == count and count then
		see("h")
	end
	local _value = if count ~= 0 and count == count and count then name else flag
	if _value ~= "" and _value then
		see("i")
	end
	local _value_1 = count or 1
	if _value_1 ~= 0 and _value_1 == _value_1 and _value_1 and flag then
		see("j")
	end
	local _value_2 = if flag == nil then name else flag
	if _value_2 ~= "" and _value_2 then
		see("k")
	end
	if flag ~= false then
		see("l")
	end
	if not flag then
		see("m")
	end
	local _value_3 = if flag == nil then (if count ~= 0 and count == count and count then name else count) else flag
	if _value_3 ~= 0 and _value_3 == _value_3 and _value_3 ~= "" and _value_3 then
		see("n")
	end
	if flag or flag == nil and count == 1 then
		see("o")
	end
	if count ~= 1 and name == "a" then
		see("p")
	end
	local turns = 0
	while count ~= 0 and count == count and count and name ~= "" and name and turns < 2 do
		turns += 1
	end
	repeat
		do
			turns += 1
		end
	until not (turns < 5 and (count ~= 0 and count == count and count or flag))
	do
		local i = 0
		local _shouldIncrement = false
		while true do
			if _shouldIncrement then
				i += 1
			else
				_shouldIncrement = true
			end
			if not (i < 2 and (name ~= "" and name or flag)) then
				break
			end
			turns += 1
		end
	end
	return seen .. tostring(turns)
end
local function values(count, name)
	return { not (count ~= 0 and count == count and count), not not (name ~= "" and name), not (count ~= 0 and count == count and count or name ~= "" and name), not (count ~= 0 and count == count and count) and name, not (count ~= 0 and count == count and count and name ~= "" and name) == true }
end
local function statementsInBetween(list)
	local steps = 0
	local step = function(value)
		steps += 1
		return value
	end
	local object = {
		zero = 0,
		one = 1,
	}
	local seen = {}
	local _value = step(1)
	local _condition = _value ~= 0 and _value == _value and _value ~= "" and _value
	if _condition then
		local _original = steps
		steps += 1
		_condition = _original ~= 0 and _original == _original and _original
	end
	local _value_1 = _condition and step("")
	if _value_1 ~= 0 and _value_1 == _value_1 and _value_1 ~= "" and _value_1 then
		table.insert(seen, "no")
	end
	local _value_2 = step(0)
	local _condition_1 = _value_2 ~= 0 and _value_2 == _value_2 and _value_2 ~= "" and _value_2
	if not _condition_1 then
		-- ▼ ReadonlyArray.some ▼
		local _result = false
		for _, value in list do
			if value > 2 then
				_result = true
				break
			end
		end
		-- ▲ ReadonlyArray.some ▲
		_condition_1 = _result
	end
	local _condition_2 = _condition_1
	if not _condition_2 then
		local _original = steps
		steps += 1
		_condition_2 = _original ~= 0 and _original == _original and _original
	end
	if _condition_2 then
		table.insert(seen, "some")
	end
	local _value_3 = object.one
	local _value_4 = _value_3 ~= 0 and _value_3 == _value_3 and _value_3 and object.zero
	if _value_4 ~= 0 and _value_4 == _value_4 and _value_4 then
		table.insert(seen, "no")
	end
	local _value_5 = object.zero
	local _value_6 = _value_5 ~= 0 and _value_5 == _value_5 and _value_5 or object.one
	if _value_6 ~= 0 and _value_6 == _value_6 and _value_6 then
		table.insert(seen, "one")
	end
	local _value_7 = object.zero
	local _condition_3 = not (_value_7 ~= 0 and _value_7 == _value_7 and _value_7)
	if _condition_3 then
		local _value_8 = object.one
		local _condition_4 = _value_8 ~= 0 and _value_8 == _value_8 and _value_8
		if _condition_4 then
			local _original = steps
			steps += 1
			_condition_4 = _original > 100
		end
		_condition_3 = not _condition_4
	end
	if _condition_3 then
		table.insert(seen, "steps")
	end
	while true do
		local _value_8 = #list ~= 0 and object.one
		if not (_value_8 ~= 0 and _value_8 == _value_8 and _value_8) then
			break
		end
		list[#list] = nil
	end
	if #list == 0 and #list - 0 == 0 then
		table.insert(seen, "empty")
	end
	return { table.concat(seen, " "), steps }
end
local function numbers(list, count)
	local seen = {}
	if #list ~= 0 then
		table.insert(seen, 1)
	end
	if #list - 1 ~= 0 then
		table.insert(seen, 2)
	end
	if bit32.band(count, 1) ~= 0 then
		table.insert(seen, 3)
	end
	local _value = count % 2
	if _value ~= 0 and _value == _value then
		table.insert(seen, 4)
	end
	local _value_1 = count - 3
	if _value_1 ~= 0 and _value_1 == _value_1 then
		table.insert(seen, 5)
	end
	if `{count}` ~= "" then
		table.insert(seen, 6)
	end
	local _array = table.clone(seen)
	local _length = #_array
	local _condition = #list
	_array[_length + 1] = if _condition ~= 0 then _condition else "none"
	local _condition_1 = #list
	_array[_length + 2] = if _condition_1 ~= 0 then "some" else _condition_1
	return _array
end
return {
	truth = truth,
	values = values,
	statementsInBetween = statementsInBetween,
	numbers = numbers,
}
