-- Compiled with roblox-ts v3.0.0
-- `ArrayLike` is an array whose methods nobody needs: roblox-ts did not add 1 to its indexes.
local function last(list)
	return list[#list]
end
local function reads(list, i)
	local first = list[1]
	local second = list[2]
	local sum = 0
	do
		local k = 0
		local _shouldIncrement = false
		while true do
			if _shouldIncrement then
				k += 1
			else
				_shouldIncrement = true
			end
			if not (k < #list) then
				break
			end
			sum += list[k + 1]
		end
	end
	local _exp = list[1]
	local _exp_1 = list[i + 1]
	local _exp_2 = last(list)
	local _result = list
	if _result ~= nil then
		_result = _result[1]
	end
	return { _exp, _exp_1, first, second, _exp_2, sum, _result }
end
return {
	reads = reads,
}
