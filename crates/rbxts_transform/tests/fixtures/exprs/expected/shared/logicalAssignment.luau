-- Compiled from src/shared/logicalAssignment.ts
-- Hand-written exprs fixture: `||=`, `&&=`, `??=`.
local function identifiers(x, y, z)
	if x == nil then
		x = 5
	end
	if not (y ~= "" and y) then
		y = "default"
	end
	if z then
		z = false
	end
	print(x, y, z)
end
local function properties(h)
	if h.n == nil then
		h.n = 1
	end
	local _value = h.s
	if not (_value ~= "" and _value) then
		h.s = "s"
	end
	if h.b then
		h.b = h.s == "x"
	end
	local _exp = getHolder().child
	if _exp.n == nil then
		_exp.n = make()
	end
end
local function elements(r)
	local _index = key()
	if r[_index] == nil then
		r[_index] = 2
	end
	local _value = r.a
	if not (_value ~= 0 and _value == _value and _value) then
		r.a = 3
	end
end
-- used as values
local function asValues(h, x)
	if x == nil then
		x = 7
	end
	local a = x
	local b = h.s
	if not (b ~= "" and b) then
		b = "q"
		h.s = b
	end
	local _value = h.b
	if _value then
		_value = true
		h.b = _value
	end
	print(a, b, _value)
	local _exp = h.child
	local _value_1 = _exp.n
	if _value_1 == nil then
		_value_1 = make()
		_exp.n = _value_1
	end
	return _value_1
end
-- a right side with prerequisites
local function rightPrereqs(h)
	local i = 0
	if h.n == nil then
		local _original = i
		i += 1
		h.n = _original
	end
	local _value = h.s
	if not (_value ~= "" and _value) then
		local _original = i
		i += 1
		h.s = `{_original}`
	end
	return i
end
return {
	identifiers = identifiers,
	properties = properties,
	elements = elements,
	asValues = asValues,
	rightPrereqs = rightPrereqs,
}
