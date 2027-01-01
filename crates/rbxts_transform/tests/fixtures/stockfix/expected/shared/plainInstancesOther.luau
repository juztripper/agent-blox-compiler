-- Compiled from src/shared/plainInstancesOther.ts
local Signal = setmetatable({}, {
	__tostring = function()
		return "Signal"
	end,
})
Signal.__index = Signal
function Signal.new(name)
	return setmetatable({
		name = name,
		listeners = {},
	}, Signal)
end
function Signal:constructor(name)
	self.name = name
	-- Those who listen.
	self.listeners = {}
end
function Signal:connect(listener)
	table.insert(self.listeners, listener)
end
return {
	Signal = Signal,
}
