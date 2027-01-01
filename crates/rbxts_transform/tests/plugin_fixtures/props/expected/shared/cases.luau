-- Compiled from src/shared/cases.ts
-- Every type the probes list, one alias each.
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
