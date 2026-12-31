-- Compiled from src/shared/classes.ts
local Decorated = setmetatable({}, {
	__tostring = function()
		return "Decorated"
	end,
})
Decorated.__index = Decorated
function Decorated.new()
	local self = setmetatable({}, Decorated)
	self:constructor()
	return self
end
function Decorated:constructor()
end
Decorated.count = 1
do
	Decorated.__probed = "probe"
end
Decorated = probeDecorator("probed")(Decorated) or Decorated
local Plain = setmetatable({}, {
	__tostring = function()
		return "Plain"
	end,
})
Plain.__index = Plain
function Plain.new()
	local self = setmetatable({}, Plain)
	self:constructor()
	return self
end
function Plain:constructor()
end
Plain.count = 2
local widget = ProbeWidget.new("probed", 5)
return {
	Decorated = Decorated,
	Plain = Plain,
	widget = widget,
}
