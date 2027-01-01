-- Compiled with roblox-ts v3.0.0
local keyOfOther = "readByKeyElsewhere"
local Other = setmetatable({}, {
	__tostring = function()
		return "Other"
	end,
})
Other.__index = Other
local function readHere(n)
	return n * 3
end
function Other.new()
	local self = setmetatable({}, Other)
	self:constructor()
	return self
end
function Other:constructor()
end
function Other:readElsewhere(n)
	return n * 2
end
function Other:readByKeyElsewhere()
	return "elsewhere"
end
function Other:run()
	return `{self:readElsewhere(1)} {self:readByKeyElsewhere()} {readHere(1)}`
end
return {
	keyOfOther = keyOfOther,
	Other = Other,
}
