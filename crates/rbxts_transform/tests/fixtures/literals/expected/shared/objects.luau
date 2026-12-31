-- Compiled from src/shared/objects.ts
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
local spreadFirst = table.clone(record)
setmetatable(spreadFirst, nil)
spreadFirst.z = 1
-- spread after fields: a loop
local spreadAfter = {
	z = 1,
}
for _k, _v in record do
	spreadAfter[_k] = _v
end
-- a spread that may be undefined
local spreadMaybe = {}
if maybe then
	for _k, _v in maybe do
		spreadMaybe[_k] = _v
	end
end
spreadMaybe.b = 2
local spreadMaybeAfter = {
	b = 2,
}
if maybe then
	for _k, _v in maybe do
		spreadMaybeAfter[_k] = _v
	end
end
-- spread of an object literal and of a call
local spreadLiteral = table.clone({
	q = 1,
})
setmetatable(spreadLiteral, nil)
spreadLiteral.r = 2
local spreadCall = table.clone(getRecord())
setmetatable(spreadCall, nil)
local twoSpreads = table.clone(record)
setmetatable(twoSpreads, nil)
if maybe then
	for _k, _v in maybe do
		twoSpreads[_k] = _v
	end
end
twoSpreads.last = true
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
