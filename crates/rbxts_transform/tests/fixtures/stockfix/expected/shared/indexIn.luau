-- Compiled with roblox-ts v3.0.0
-- `index in list` is about the element that `list[index]` is, where roblox-ts asks Luau for the one before it.
local function lists()
	local list = { 1, 2, 3 }
	local i = 2
	local _next = function()
		i += 1
		return i
	end
	local has = function(values, index)
		return values[index + 1] ~= nil
	end
	local missing = function(values)
		return values and values[1] ~= nil
	end
	return { list[1] ~= nil, list[i + 1] ~= nil, list[4] ~= nil, list[i] ~= nil, list[_next() + 1] ~= nil, has({ "a" }, 0), has({ "a" }, 1), missing({ 1 }) }
end
local function records()
	local record = {
		[0] = 1,
		x = 1,
	}
	return { record[0] ~= nil, record[1] ~= nil, record.x ~= nil }
end
-- types of `@rbxts/types` that are tables can be spread
local function response(answer)
	local Body = answer.Body
	local _rest = {}
	for _key, _value in answer do
		if _key ~= "Body" then
			_rest[_key] = _value
		end
	end
	local rest = _rest
	local _object = table.clone(rest)
	setmetatable(_object, nil)
	_object.Body = `{Body}!`
	return _object
end
return {
	lists = lists,
	records = records,
	response = response,
}
