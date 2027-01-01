-- Compiled from src/shared/privateMethodsOther.ts
local Quiet = setmetatable({}, {
	__tostring = function()
		return "Quiet"
	end,
})
Quiet.__index = Quiet
function Quiet.new()
	return setmetatable({}, Quiet)
end
function Quiet:constructor()
end
function Quiet:text()
	return "quiet"
end
function Quiet:say()
	return self:text()
end
local Base = Quiet
return {
	Base = Base,
}
