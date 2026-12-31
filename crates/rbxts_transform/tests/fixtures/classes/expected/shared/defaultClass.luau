-- Compiled with roblox-ts v3.0.0
-- an anonymous default-exported class
local default = setmetatable({}, {
	__tostring = function()
		return "default"
	end,
})
default.__index = default
function default.new()
	local self = setmetatable({}, default)
	self:constructor()
	return self
end
function default:constructor()
end
function default:method()
	return 1
end
default.value = 1
return {
	default = default,
}
