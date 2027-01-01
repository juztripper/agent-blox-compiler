-- Compiled from src/shared/baseNamesOther.ts
local Other = setmetatable({}, {
	__tostring = function()
		return "Other"
	end,
})
Other.__index = Other
function Other.new()
	return setmetatable({}, Other)
end
function Other:constructor()
end
function Other:value()
	return 5
end
return {
	Other = Other,
}
