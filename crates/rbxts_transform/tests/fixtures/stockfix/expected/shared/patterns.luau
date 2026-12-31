-- Compiled from src/shared/patterns.ts
-- What a pattern takes apart is called after its type, and names that are read one after the other share a line.
local item = {
	id = "sword",
	count = 3,
	stats = {
		hp = 10,
	},
	["größe"] = {
		width = 2,
	},
}
local function named(_item, _uiProps, _item_1, _pair)
	local id, count = _item.id, _item.count
	local title = _uiProps.title
	local other = _item_1.count
	local a, b = _pair[1], _pair[2]
	return { id, count, title, other, a, b }
end
local function unnamed(_param, _param_1, _param_2)
	local x, y = _param.x, _param.y
	local first = _param_1[1]
	local hp = _param_2.hp
	return { x, y, first, hp }
end
local function nested(_item)
	local _stats = _item.stats
	local hp, armor = _stats.hp, _stats.armor
	if armor == nil then
		armor = hp
	end
	local _binding = _item["größe"]
	local width = _binding.width
	local count = _item.count
	return { hp, armor, width, count }
end
local function long(_place)
	local positionAcross = _place.positionAcross
	local positionUpwards = _place.positionUpwards
	local positionForward = _place.positionForward
	local rotationAround = _place.rotationAround
	return positionAcross + positionUpwards + positionForward + rotationAround
end
local function defaults()
	local changing = {
		b = 1,
		c = 2,
		d = 3,
	}
	local function change()
		changing.b = 10
		changing.c = 20
		return 0
	end
	-- `b` is read before the default changes it, `c` and `d` after
	local b, a = changing.b, changing.a
	if a == nil then
		a = change()
	end
	local c, d = changing.c, changing.d
	return { a, b, c, d }
end
local function variables()
	local function get()
		return item
	end
	local id, count = item.id, item.count
	local _item = get()
	local again, stats = _item.id, _item.stats
	local _binding = ({ { 1, 2 }, { 3 } })[1]
	local x, y = _binding[1], _binding[2]
	local total = 0
	for _, _item_1 in { item, get() } do
		local each, _stats = _item_1.count, _item_1.stats
		local hp = _stats.hp
		total += each * hp
	end
	return { id, count, again, stats.hp, x, y, total }
end
local function run()
	local _list = named(item, {
		title = "Shop",
	}, item, { 1, 2 })
	local _length = #_list
	local _array = table.move(_list, 1, _length, 1, {})
	local _list_1 = unnamed({
		x = 1,
		y = 2,
	}, { "a" }, {
		hp = 5,
	})
	local _listLength = #_list_1
	table.move(_list_1, 1, _listLength, _length + 1, _array)
	_length += _listLength
	local _list_2 = nested(item)
	table.move(_list_2, 1, #_list_2, _length + 1, _array)
	return _array
end
return {
	named = named,
	unnamed = unnamed,
	nested = nested,
	long = long,
	defaults = defaults,
	variables = variables,
	run = run,
}
