-- Compiled with roblox-ts v3.0.0
-- Luau code whose typings say that it returns, or takes from a callback, one value or several (jecs, charm, vide, sift):
-- roblox-ts 3.0.0 compiled these, its master refuses them.
local function severalResults()
	local one = world:get(1)
	local a, b, c = world:get(2, "x", true)
	local d
	local e
	d, e = read(3, 4)
	local stored = { read(5, 6) }
	local _array = { one, a, b, c, d, e, #stored, (select(2, read(7, 8))) }
	local _list = { read(9, 10) }
	table.move(_list, 1, #_list, 9, _array)
	return _array
end
local function optionalReceiver()
	local maybe = world
	local _pair = maybe
	if _pair ~= nil then
		_pair = { _pair:get(1, 2) }
	end
	local pair = _pair
	return #pair
end
local named = function(value, key)
	return value * 2, key
end
local function severalResultsOfACallback()
	return { mapEntries({
		a = 1,
	}, function(value, key)
		return value, key .. "!"
	end), mapEntries({
		a = 1,
	}, named), mapEntries({
		a = 1,
	}, function(value)
		return value
	end) }
end
local function eitherResultOfACallback(limit)
	return mapEntries({
		a = 1,
	}, function(value, key)
		if value > limit then
			return value, key
		end
		if value == limit then
			return value
		end
	end)
end
return {
	severalResults = severalResults,
	optionalReceiver = optionalReceiver,
	severalResultsOfACallback = severalResultsOfACallback,
	eitherResultOfACallback = eitherResultOfACallback,
}
