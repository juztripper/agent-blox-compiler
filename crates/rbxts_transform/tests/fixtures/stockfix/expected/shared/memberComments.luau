-- Compiled from src/shared/memberComments.ts
-- Comments of class members are kept. roblox-ts only keeps those of statements.
local Shop = setmetatable({}, {
	__tostring = function()
		return "Shop"
	end,
})
Shop.__index = Shop
-- Opens the shop.
function Shop.new(first)
	local self = setmetatable({}, Shop)
	self:constructor(first)
	return self
end
function Shop:constructor(first)
	-- What it sells.
	self.items = {}
	-- the first item
	table.insert(self.items, first)
	-- open now
end
--[[
	Adds an item.
	@returns how many it has
]]
function Shop:add(item)
	local _exp = self.items
	table.insert(_exp, item)
	return #_exp
end
-- How many there are.
Shop.count = 0
-- all shops
do
	Shop.count += 1
end
local function use()
	return { Shop.new("a"):add("b"), Shop.count }
end
return {
	use = use,
	Shop = Shop,
}
