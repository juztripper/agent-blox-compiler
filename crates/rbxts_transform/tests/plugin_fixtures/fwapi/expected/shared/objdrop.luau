-- Compiled from src/shared/objdrop.ts
-- ObjectEdits::drop: a written member left out of the literal a TS transformer rebuilt, an accessor included (no
-- "Getters and Setters are not supported!"), and `attributes` appended in its stead with a deferred value
local k = 0
local getter = {
	tag = "x",
	attributes = {
		name = h(1),
	},
	w = 4,
}
local setter = {
	tag = h(1),
}
local _original = k
k += 1
setter.attributes = if _original > 0 then h(2) else h(3)
setter.w = 4
local field = {
	a = h(1),
	b = h(3),
	attributes = h(4),
	w = 4,
}
local method = {
	a = h(1),
}
local _original_1 = k
k += 1
method.attributes = {
	x = if _original_1 > 0 then h(2) else h(3),
}
method.w = 4
local spread = table.clone({
	s = h(1),
})
setmetatable(spread, nil)
spread.b = h(2)
spread.attributes = h(3)
spread.w = 4
return {
	getter = getter,
	setter = setter,
	field = field,
	method = method,
	spread = spread,
}
