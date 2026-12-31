-- Compiled from src/shared/objemitted.ts
-- compile_object_literal with FieldOrder::Emitted: the literal as a TS transformer rebuilt it, members reversed and
-- `w = 4` appended first, evaluated in that order (a table built inline until a member needs statements)
local i = 0
local plain = {
	w = 4,
	c = true,
	b = "x",
	a = 1,
}
local effects = {
	w = 4,
	m = function(self)
		return f(4)
	end,
}
for _k, _v in {
	s = f(3),
} do
	effects[_k] = _v
end
effects.b = f(2)
effects.a = f(1)
local statements = {
	w = 4,
	[f(5)] = 6,
	c = f(4),
}
local _original = i
i += 1
statements.b = if _original > 0 then f(2) else f(3)
statements.a = f(1)
return {
	plain = plain,
	effects = effects,
	statements = statements,
}
