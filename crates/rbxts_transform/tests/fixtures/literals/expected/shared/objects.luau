-- Compiled with roblox-ts v3.0.0
-- Hand-written literals fixture: object literals.
local key = "k"
local a = 1
-- function declarations first: TypeScript 5 lists them first among the exports, TypeScript 7 in source order
local function build(x)
	return {
		x = x,
		y = x + 1,
		nested = {
			x = x,
		},
	}
end
local function passes()
	local _object = table.clone(record)
	setmetatable(_object, nil)
	print({
		a = 1,
	}, _object)
end
local plain = {
	a = 1,
	b = "two",
	["c-d"] = true,
	[3] = 4,
	[key] = 5,
	["end"] = nil,
}
local shorthand = {
	a = a,
	key = key,
}
local computed = {
	[getKey()] = 1,
	[`t{a}`] = 2,
	literal = 3,
}
local empty = {}
local keys = {
	[-1] = "negative",
	[1.5] = "fraction",
	[`plain`] = 0,
	valid = 1,
	["not valid"] = 2,
}
local nested = {
	inner = {
		deep = {
			deeper = a,
		},
	},
	list = { 1, 2 },
}
-- statements needed by a value end the inline map
local withPrereqs = {
	first = getKey(),
	second = n or 2,
	third = 3,
}
-- and so do those needed by a computed key
local keyPrereqs = {
	first = 1,
	[n or "fallback"] = 2,
	last = 3,
}
-- spread first: table.clone
local _object = table.clone(record)
setmetatable(_object, nil)
_object.z = 1
local spreadFirst = _object
-- spread after fields: a loop
local _object_1 = {
	z = 1,
}
for _k, _v in record do
	_object_1[_k] = _v
end
local spreadAfter = _object_1
-- a spread that may be undefined
local _object_2 = {}
if maybe then
	for _k, _v in maybe do
		_object_2[_k] = _v
	end
end
_object_2.b = 2
local spreadMaybe = _object_2
local _object_3 = {
	b = 2,
}
if maybe then
	for _k, _v in maybe do
		_object_3[_k] = _v
	end
end
local spreadMaybeAfter = _object_3
-- spread of an object literal and of a call
local _object_4 = table.clone({
	q = 1,
})
setmetatable(_object_4, nil)
_object_4.r = 2
local spreadLiteral = _object_4
local _object_5 = table.clone(getRecord())
setmetatable(_object_5, nil)
local spreadCall = _object_5
local _object_6 = table.clone(record)
setmetatable(_object_6, nil)
if maybe then
	for _k, _v in maybe do
		_object_6[_k] = _v
	end
end
_object_6.last = true
local twoSpreads = _object_6
-- a computed method name with statements: they go before the object, which stays inline
local methodKeyPrereqs = {
	first = 1,
	[n or "fallback"] = function(self)
		return 2
	end,
	last = 3,
}
return {
	build = build,
	passes = passes,
	plain = plain,
	shorthand = shorthand,
	computed = computed,
	empty = empty,
	keys = keys,
	nested = nested,
	withPrereqs = withPrereqs,
	keyPrereqs = keyPrereqs,
	spreadFirst = spreadFirst,
	spreadAfter = spreadAfter,
	spreadMaybe = spreadMaybe,
	spreadMaybeAfter = spreadMaybeAfter,
	spreadLiteral = spreadLiteral,
	spreadCall = spreadCall,
	twoSpreads = twoSpreads,
	methodKeyPrereqs = methodKeyPrereqs,
}
