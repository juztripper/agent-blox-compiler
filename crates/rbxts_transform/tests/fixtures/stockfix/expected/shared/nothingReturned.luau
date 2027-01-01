-- Compiled from src/shared/nothingReturned.ts
-- A function that ends without `return` gives no value, not `nil`, which Luau's functions count: `table.insert(a, f())`
-- failed when an assertion hid it.
local function some(x)
	if x ~= nil then
		return x
	end
end
local function pushed()
	local list = {}
	table.insert(list, (some(1)))
	table.insert(list, (some()))
	-- ▼ Array.push ▼
	table.insert(list, (some(2)))
	table.insert(list, (some()))
	table.insert(list, (some(3)))
	-- ▲ Array.push ▲
	return list
end
local function compared()
	return { table.find({ 1 }, (some())) ~= nil, tostring((some())), tostring((some())), type((some())) == "nil" }
end
local function returned()
	local function pair()
		return 1, (some())
	end
	return select("#", pair())
end
return {
	pushed = pushed,
	compared = compared,
	returned = returned,
}
