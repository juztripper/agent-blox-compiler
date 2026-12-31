-- Compiled from src/shared/decorators.ts
local WithCall = setmetatable({}, {
	__tostring = function()
		return "WithCall"
	end,
})
WithCall.__index = WithCall
function WithCall.new()
	local self = setmetatable({}, WithCall)
	self:constructor()
	return self
end
function WithCall:constructor()
end
do
	WithCall.__probed = "probe"
end
WithCall = probeDecoSelf("x")(WithCall) or WithCall
local WithoutCall = setmetatable({}, {
	__tostring = function()
		return "WithoutCall"
	end,
})
WithoutCall.__index = WithoutCall
function WithoutCall.new()
	local self = setmetatable({}, WithoutCall)
	self:constructor()
	return self
end
function WithoutCall:constructor()
end
do
	WithoutCall.__probed = "probe"
end
WithoutCall = probeDecoSelfPlain(WithoutCall) or WithoutCall
return {
	WithCall = WithCall,
	WithoutCall = WithoutCall,
}
