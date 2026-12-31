-- Compiled from src/shared/arrayLikes.ts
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
		while k < #list do
			sum += list[k + 1]
			k += 1
		end
	end
	return { list[1], list[i + 1], first, second, last(list), sum, list and list[1] }
end
-- a field that a type adds to an array is no index: roblox-ts added 1 to its name
local function named()
	local list = { 1, 2 }
	local key = "label"
	list.label = "a"
	list[key] = `{list.label}b`
	local label = list.label
	local before = { list[1], list.label, label }
	list.label = nil
	local _length = #before
	local _array = table.move(before, 1, _length, 1, table.create(_length + 1))
	_array[_length + 1] = list[key] or "none"
	return _array
end
-- an index can be written as text
local function indexesAsText()
	local list = { 5, 6, 7 }
	local last = "2"
	local either = if #list > 2 then "1" else "0"
	local second = list[2]
	list[1] += 10
	local third = 0
	local _binding = { 1, 2, 3 }
	local _binding_1 = table.move(_binding, 1, #_binding, 1, {})
	list[2] = _binding_1[1]
	third = _binding_1[3]
	return { list[1], second, list[last + 1], list[either + 1], third }
end
return {
	reads = reads,
	named = named,
	indexesAsText = indexesAsText,
}
