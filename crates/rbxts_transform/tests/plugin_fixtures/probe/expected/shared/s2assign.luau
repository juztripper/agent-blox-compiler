-- Compiled from src/shared/s2assign.ts
-- the assignment hook: `this.attrs.<key> …` becomes `self:setAttribute("<key>", value[, true])`
local Comp = setmetatable({}, {
	__tostring = function()
		return "Comp"
	end,
})
Comp.__index = Comp
function Comp.new()
	return setmetatable({
		attrs = {
			count = 0,
			label = "",
		},
		plain = {
			count = 0,
		},
	}, Comp)
end
function Comp:constructor()
	-- @probeattrs
	self.attrs = {
		count = 0,
		label = "",
	}
	self.plain = {
		count = 0,
	}
end
function Comp:run()
	self:setAttribute("count", 1)
	self:setAttribute("count", self.attrs.count + 2)
	self:setAttribute("label", self.attrs.label .. "x")
	self:setAttribute("count", self.attrs.count + 1)
	local a = self:setAttribute("count", self.attrs.count + 1, true)
	local b = self:setAttribute("count", self.attrs.count + 1)
	local c = self:setAttribute("count", 5)
	local _condition = self.attrs.flag
	self:setAttribute("flag", if _condition == nil then true else _condition)
	self:setAttribute("count", self.attrs.count - sideEffect())
	self:setAttribute("flag", nil)
	self.plain.count = 1
	do
		local i = 0
		while i < 2 do
			print(i)
			self:setAttribute("count", self.attrs.count + 1)
		end
	end
	-- claimed inside parentheses of a `for` head: the parentheses wrap the value
	do
		self:setAttribute("count", 0)
		while self.attrs.count < 1 do
			print(a)
			self:setAttribute("count", self.attrs.count + 1)
		end
	end
	return { a, b, c }
end
return {
	Comp = Comp,
}
