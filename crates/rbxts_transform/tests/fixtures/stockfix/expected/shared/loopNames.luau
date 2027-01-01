-- Compiled from src/shared/loopNames.ts
-- A loop variable whose name hides a global that the compiled code calls. roblox-ts checks the names of other
-- variables, but not of an optimized `for` loop and of `for (const [k, v] of map)`: `push` used the variable as `table`.
local function optimized()
	local list = {}
	for _table = 0, 2 do
		table.insert(list, _table)
	end
	return list
end
local function mapped()
	local list = {}
	for _string, _table in {
		a = 1,
	} do
		table.insert(list, string.upper(`{_string}{_table}`))
	end
	return list
end
local function matched()
	local list = {}
	for _table in string.gmatch("a b", "%a") do
		table.insert(list, _table)
	end
	return list
end
-- next to a name that the temporary could take, captured, nested, and with a default that reads the other name
local function uses()
	local _type = 5
	local read = {}
	for _type_1, _next in {
		a = "b",
	} do
		if _next == nil then
			_next = _type_1
		end
		for _next_1 = 1, 2 do
			table.insert(read, function()
				return `{_type_1}{_next_1}{_type}`
			end)
		end
		table.insert(read, function()
			return _next
		end)
	end
	-- ▼ ReadonlyArray.map ▼
	local _newValue = table.create(#read)
	local _last = if getmetatable(read) == nil then table.maxn(read) else math.huge
	for _k, f in read do
		if _k > _last then
			continue
		end
		_newValue[_k] = f()
	end
	-- ▲ ReadonlyArray.map ▲
	return _newValue
end
return {
	optimized = optimized,
	mapped = mapped,
	matched = matched,
	uses = uses,
}
