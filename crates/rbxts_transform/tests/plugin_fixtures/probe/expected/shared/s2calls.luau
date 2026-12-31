-- Compiled with roblox-ts v3.0.0
-- optional method calls by receiver: the receiver is `_self`, the call lowered inside the nil check
local _probeMethod = marked.probeMethod
local o1 = _probeMethod and marked:probed(1)
local _probeMethod_1 = maybeMarked and maybeMarked.probeMethod
local o2 = _probeMethod_1 and maybeMarked:probed(2)
local _probeMethod_2 = marked.probeMethod
if _probeMethod_2 then
	marked:probed(3)
end
-- non-method optional calls by symbol: compile_receiver binds the receiver before the callee is read from it
local _self = holder
local _fn = _self.fn
local f1 = _fn and useRecv(_self, 1)
local _self_1 = getHolder().inner
local _fn_1 = _self_1.fn
local f2 = _fn_1 and useRecv(_self_1, sideEffect())
local _fn_2
if maybeHolder then
	local _self_2 = maybeHolder
	_fn_2 = _self_2.fn
end
local f3 = _fn_2 and useRecv(_self_2, 3)
local _mm = holder.mm
local f4 = _mm and useRecv(holder, 4)
local _sf = holder.sf
local f5 = _sf and wrap(_sf(5))
local _self_2 = holder
local _f6 = _self_2.fn
local f6 = _f6 and useRecv(_self_2, 6)
-- super calls by symbol
local Sub
do
	local super = SelfBase
	Sub = setmetatable({}, {
		__tostring = function()
			return "Sub"
		end,
		__index = super,
	})
	Sub.__index = Sub
	function Sub.new(...)
		local self = setmetatable({}, Sub)
		return self:constructor(...) or self
	end
	function Sub:constructor(...)
		super.constructor(self, ...)
	end
	function Sub:m(v)
		return wrap(super.m(self, v))
	end
	function Sub:n(v)
		local _n = super.n
		return _n and _n(self, v, "injected", nil) or 0
	end
end
return {
	o1 = o1,
	o2 = o2,
	f1 = f1,
	f2 = f2,
	f3 = f3,
	f4 = f4,
	f5 = f5,
	f6 = f6,
	Sub = Sub,
}
