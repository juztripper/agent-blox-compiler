-- Compiled from src/shared/objmove.ts
-- compile_object_literal_with: the literal a TS transformer rebuilt as `{ ...others, w: extra, moved: value }`, the
-- generated values built at their places in the emitted order (`replace_deferred`, `append_deferred`), so their
-- statements run after the fields before them: `local _left = "w"`, the statements, `_object[_left] = value`
local j = 0
local plain = {
	a = 1,
	w = 3,
	moved = 2,
}
local valueStatements = {
	a = g(1),
	b = g(3),
	w = g(6),
}
local _original = j
j += 1
valueStatements.moved = if _original > 0 then g(4) else g(5)
local both = {
	a = g(1),
	[g(2)] = 3,
}
local _original_1 = j
j += 1
both.w = if _original_1 > 1 then g(7) else g(8)
local _original_2 = j
j += 1
both.moved = if _original_2 > 0 then g(4) else g(5)
local nested = {
	a = g(1),
	w = g(7),
}
local _original_3 = j
j += 1
nested.moved = {
	x = if _original_3 > 0 then g(4) else g(5),
	y = g(6),
}
local extraOnly = {
	a = g(1),
}
local _original_4 = j
j += 1
extraOnly.w = if _original_4 > 0 then g(3) else g(4)
extraOnly.moved = g(2)
local computedFirst = {
	[g(1)] = 1,
	w = 4,
	moved = 3,
}
return {
	plain = plain,
	valueStatements = valueStatements,
	both = both,
	nested = nested,
	extraOnly = extraOnly,
	computedFirst = computedFirst,
}
