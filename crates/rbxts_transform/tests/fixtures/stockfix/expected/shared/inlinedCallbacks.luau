-- Compiled with roblox-ts v3.0.0
-- Callbacks that become the body of their loop: rbxts-rs 0.3.1 named the loop's own variables as the program's.
-- the loop's unused key hid the program's `_`
local function outerUnderscore()
	local _ = 2
	-- ▼ ReadonlyArray.filter ▼
	local _newValue = {}
	local _length = 0
	for _1, x in { 1, 2, 3 } do
		if x > _ then
			_length += 1
			_newValue[_length] = x
		end
	end
	-- ▲ ReadonlyArray.filter ▲
	local kept = _newValue
	-- ▼ ReadonlyArray.find ▼
	local _result
	for _1, x in { 1, 2 } do
		if x == _ then
			_result = x
			break
		end
	end
	-- ▲ ReadonlyArray.find ▲
	local found = _result
	local seen = {}
	for _1, v in {
		a = 1,
	} do
		table.insert(seen, _ + v)
	end
	for _1, _ in { 10 } do
		for _1, x in { 1 } do
			table.insert(seen, x + _)
		end
	end
	local _array = { #kept, found }
	local _length_1 = #_array
	table.move(seen, 1, #seen, _length_1 + 1, _array)
	return _array
end
-- `_ += x` was a write to the loop's key
local function writtenUnderscore()
	local _ = 0
	for _1, x in { 1, 2, 3 } do
		_ += x
	end
	return _
end
-- loops in loops do not need to number the keys that nothing reads
local function nestedLoops(rows)
	local sum = 0
	for _, row in rows do
		for _, x in row do
			sum += x
		end
	end
	return sum
end
-- `for _k, _k in rows` lost the index
local function itemNamedAsKey()
	local _k_1 = 100
	local _exp = { 7, 8 }
	-- ▼ ReadonlyArray.map ▼
	local _newValue = table.create(#_exp)
	for _k_2, _k in _exp do
		local i = _k_2 - 1
		_newValue[_k_2] = i
	end
	-- ▲ ReadonlyArray.map ▲
	local _exp_1 = _newValue[2]
	local _exp_2 = { 10, 20 }
	-- ▼ ReadonlyArray.map ▼
	local _newValue_1 = table.create(#_exp_2)
	for _k_2, _k in _exp_2 do
		_newValue_1[_k_2] = _k * 2
	end
	-- ▲ ReadonlyArray.map ▲
	local _exp_3 = _newValue_1[2]
	-- ▼ ReadonlyArray.findIndex ▼
	local _result = -1
	for _i_1, _i in { 10, 20 } do
		if _i == 20 then
			_result = _i_1 - 1
			break
		end
	end
	-- ▲ ReadonlyArray.findIndex ▲
	-- ▼ ReadonlyArray.find ▼
	local _result_1
	for _i_1, _i in { 5, 6 } do
		local n = _i_1 - 1
		if n == 1 then
			_result_1 = _i
			break
		end
	end
	-- ▲ ReadonlyArray.find ▲
	-- ▼ ReadonlyArray.filter ▼
	local _newValue_2 = {}
	local _length = 0
	for _k_2, _k in { 10, 20 } do
		local i = _k_2 - 1
		if i == 1 then
			_length += 1
			_newValue_2[_length] = _k
		end
	end
	-- ▲ ReadonlyArray.filter ▲
	local _exp_4 = _newValue_2[1]
	-- ▼ ReadonlyArray.every ▼
	local _result_2 = true
	for _k_2, _k in { 10, 20 } do
		local i = _k_2 - 1
		if not (i < 2) then
			_result_2 = false
			break
		end
	end
	-- ▲ ReadonlyArray.every ▲
	local _exp_5 = { 1, 2 }
	-- ▼ ReadonlyArray.map ▼
	local _newValue_3 = table.create(#_exp_5)
	for _k_2, _k_1 in _exp_5 do
		local _k = _k_2 - 1
		_newValue_3[_k_2] = _k_1 * _k
	end
	-- ▲ ReadonlyArray.map ▲
	local _exp_6 = _newValue_3[2]
	local _exp_7 = { 1, 2 }
	-- ▼ ReadonlyArray.map ▼
	local _newValue_4 = table.create(#_exp_7)
	for _k_2, _k in _exp_7 do
		local i = _k_2 - 1
		_newValue_4[_k_2] = _k * i + _k_1
	end
	-- ▲ ReadonlyArray.map ▲
	return { _exp_1, _exp_3, _result, _result_1, _exp_4, _result_2, _exp_6, _newValue_4[2] }
end
-- a level counts the functions on the stack, so the callback has to stay one: without it, the error has no position
local function errorLevel()
	local _, message = pcall(function()
		local _arg0 = function(x)
			if x == 1 then
				error("bad", 2)
			end
		end
		for _k, _v in { 1 } do
			_arg0(_v)
		end
		return nil
	end)
	return (string.match(message, "^.+:%d+: bad$")) ~= nil
end
return {
	outerUnderscore = outerUnderscore,
	writtenUnderscore = writtenUnderscore,
	nestedLoops = nestedLoops,
	itemNamedAsKey = itemNamedAsKey,
	errorLevel = errorLevel,
}
