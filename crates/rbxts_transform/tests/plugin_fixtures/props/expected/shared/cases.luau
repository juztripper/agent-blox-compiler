-- Compiled from src/shared/cases.ts
-- Every type the probes list, one alias each.
-- bases in two files: own members, then each base's in the order of `extends`, whatever the files' order:
-- `own, s2, s1, f2, f1`. (TypeScript 7.1.0-beta sorted by position without comparing files, and took `First`'s
-- members, at offsets inside this declaration, for own ones: `f2, f1, own, s2, s1`.)
local spread = table.clone(objA)
setmetatable(spread, nil)
for _k, _v in objB do
	spread[_k] = _v
end
spread.last = 1
local _a = big.a
local _rest = {}
for _key, _value in big do
	if _key ~= "a" then
		_rest[_key] = _value
	end
end
local rest = _rest
return nil
