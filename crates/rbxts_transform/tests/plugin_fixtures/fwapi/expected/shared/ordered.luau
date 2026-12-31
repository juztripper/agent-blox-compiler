-- Compiled with roblox-ts v3.0.0
-- Cx::ordered_element_call: `o[k](o, args)` built from compiled parts, as roblox-ts orders an element call
local c1 = o[k](o, x or f(1), f(2))
local _self = get()
local c2 = _self.m(_self, f(3), x or 4)
local c3 = o[key()](o, 5, 6)
local _fn = o[k]
local _exp = f(7)
k = "n"
local _ = k
local c4 = _fn(o, _exp, 8)
return {
	c1 = c1,
	c2 = c2,
	c3 = c3,
	c4 = c4,
}
