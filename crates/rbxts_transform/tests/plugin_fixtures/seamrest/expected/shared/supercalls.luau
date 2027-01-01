-- Compiled from src/shared/supercalls.ts
-- `super.m()` and `super.m?.()` claimed by symbol, and a `super` callee whose key `property_key` rewrites: each keeps
-- `self` as the receiver.
local Sub = setmetatable({}, {
	__tostring = function()
		return "Sub"
	end,
	__index = SeamBase,
})
Sub.__index = Sub
function Sub.new(value)
	local self = setmetatable({}, Sub)
	self:constructor(value)
	return self
end
function Sub:constructor(value)
	SeamBase.constructor(self, value)
end
function Sub:m(v)
	return wrap(SeamBase.k_m(self, v))
end
function Sub:n(v)
	local _k_n = SeamBase.k_n
	return _k_n and _k_n(self, v, "injected", nil) or -1
end
function Sub:probeKeyed()
	return SeamBase.k_probeKeyed(self) + 1
end
return {
	Sub = Sub,
}
