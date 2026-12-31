-- Compiled with roblox-ts v3.0.0
-- computed keys: offered to property_key with the key of a single string literal type, else `None` (declined)
local ka = "a"
local km = "m"
local c1 = keyed.k_a
keyName()
local c2 = keyed.k_b
keyed.k_a = 1
keyName()
keyed.k_b += 2
local c3 = keyed:k_m(1)
keyName()
local c4 = keyed:k_m(2)
local _k_m = keyed.k_m
local c5 = _k_m and _k_m(keyed, 3)
local c6 = maybeKeyed and maybeKeyed.k_a
local c7 = keyed[anyKey]
local c8 = keyedList[0]
keyName()
keyed.k_opt = nil
local c9 = "marked=marked:-;marked=marked:the marked one;maybeMarked=maybeMarked:piped text;keyed=keyed:-"
-- a rewritten key drops an argument that only reads (an identifier, an enum member); one with effects is still
-- evaluated, as a call statement when it is a call behind parentheses or a cast
local SK = {
	A = "a",
	M = "m",
}
local KeyNS = {}
do
	local _container = KeyNS
	local Inner = {
		B = "b",
	}
	_container.Inner = Inner
end
local c10 = keyed.k_a
local c11 = keyed:k_m(4)
local c12 = maybeKeyed and maybeKeyed.k_b
keyed.k_a = 5
keyName()
local c13 = keyed.k_a
local _ = keyed.k_s
local c14 = keyed.k_a
local c15 = keyed.k_b
-- optional chains with a rewritten computed key: the key is evaluated after its receiver, and not at all when an
-- optional receiver is nil
local kv = 0
local _o1 = getMaybeKeyed()
local _k_m_1
if _o1 then
	keyName()
	_k_m_1 = _o1.k_m
end
local o1 = _k_m_1 and _k_m_1(_o1, val())
local _o2 = getMaybeKeyed()
local _k_f
if _o2 then
	keyName()
	_k_f = _o2.k_f
end
local o2 = _k_f and _k_f(val())
local _o3 = getMaybeKeyed()
if _o3 then
	keyName()
	_o3 = _o3.k_a
end
local o3 = _o3
local _o4 = getMaybeKeyed()
if _o4 then
	keyName()
	_o4 = _o4:k_m(val())
end
local o4 = _o4
local _o5 = getKeyed()
keyName()
local _k_m_2 = _o5.k_m
local o5 = _k_m_2 and _k_m_2(_o5, val())
local _o6 = getMaybeKeyed()
local _inner = _o6 and _o6.k_inner
local _k_m_3
if _inner then
	keyName()
	_k_m_3 = _inner.k_m
end
local o6 = _k_m_3 and _k_m_3(_inner, val())
local _o7 = getMaybeKeyed()
local _k_h
if _o7 then
	keyName()
	_k_h = _o7.k_h
end
local _o7_1 = _k_h and _k_h(val())
local _k_g
if _o7_1 then
	keyName()
	_k_g = _o7_1.k_g
end
local o7 = _k_g and _k_g(_o7_1, val())
local _o8 = getMaybeKeyed()
if _o8 then
	keyName()
	local _o8_1 = _o8:k_g(val())
	local _k_h_1
	if _o8_1 then
		keyName()
		_k_h_1 = _o8_1.k_h
	end
	if _k_h_1 then
		local _exp = _k_h_1(val())
		keyName()
		_k_h_1 = _exp.k_a
	end
	_o8 = _k_h_1
end
local o8 = _o8
local _o9 = getMaybeKeyed()
local _k_m_4
if _o9 then
	kv = 1
	local _1 = kv
	_k_m_4 = _o9.k_m
end
local o9 = _k_m_4 and _k_m_4(_o9, val())
local _k_f_1
if maybeKeyed then
	keyName()
	_k_f_1 = maybeKeyed.k_f
end
local o10 = _k_f_1 and _k_f_1(val())
local _o11 = getMaybeKeyed()
local _k_m_5 = _o11 and _o11.k_m
local o11 = _k_m_5 and _k_m_5(_o11, val())
local _result = getMaybeKeyed()
local _k_m_6
if _result then
	keyName()
	_k_m_6 = _result.k_m
end
if _k_m_6 then
	_k_m_6(_result, val())
end
local _result_1 = getMaybeKeyed()
if _result_1 then
	keyName()
	_result_1.k_opt = nil
end
-- assignments with a computed key: the hook compiles `key_node`
local CompKeys
do
	CompKeys = setmetatable({}, {
		__tostring = function()
			return "CompKeys"
		end,
	})
	CompKeys.__index = CompKeys
	function CompKeys.new(...)
		local self = setmetatable({}, CompKeys)
		return self:constructor(...) or self
	end
	function CompKeys:constructor()
		self.attrs = {
			count = 0,
			label = "",
		}
	end
	function CompKeys:run(k)
		local kc = "count"
		self:setAttribute("count", 2)
		self:setAttribute(k, 1)
	end
end
return {
	c1 = c1,
	c2 = c2,
	c3 = c3,
	c4 = c4,
	c5 = c5,
	c6 = c6,
	c7 = c7,
	c8 = c8,
	c9 = c9,
	c10 = c10,
	c11 = c11,
	c12 = c12,
	c13 = c13,
	c14 = c14,
	c15 = c15,
	o1 = o1,
	o2 = o2,
	o3 = o3,
	o4 = o4,
	o5 = o5,
	o6 = o6,
	o7 = o7,
	o8 = o8,
	o9 = o9,
	o10 = o10,
	o11 = o11,
	CompKeys = CompKeys,
}
