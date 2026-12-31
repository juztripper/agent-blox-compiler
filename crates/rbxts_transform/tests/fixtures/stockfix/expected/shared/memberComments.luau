-- Compiled with roblox-ts v3.0.0
-- Comments of class members are kept. roblox-ts only keeps those of statements.
local Shop
do
	Shop = setmetatable({}, {
		__tostring = function()
			return "Shop"
		end,
	})
	Shop.__index = Shop
	function Shop.new(...)
		local self = setmetatable({}, Shop)
		return self:constructor(...) or self
	end
	-- Opens the shop.
	function Shop:constructor(first)
		-- What it sells.
		self.items = {}
		-- the first item
		table.insert(self.items, first)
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
end
local function use()
	return { Shop.new("a"):add("b"), Shop.count }
end
return {
	use = use,
	Shop = Shop,
}
