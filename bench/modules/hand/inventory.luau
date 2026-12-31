--!strict
export type Item = { read id: string, read maxStack: number, read weight: number }
export type Stack = { id: string, count: number }
export type Inventory = { capacity: number, stacks: { Stack } }

local function createInventory(capacity: number): Inventory
	return { capacity = capacity, stacks = {} }
end

-- Adds items to open stacks first, then to new ones. Returns how many did not fit.
local function addItem(inventory: Inventory, item: Item, count: number): number
	local id, maxStack = item.id, item.maxStack
	local stacks = inventory.stacks
	for _, stack in stacks do
		if count <= 0 then
			break
		end
		if stack.id == id and stack.count < maxStack then
			local moved = math.min(count, maxStack - stack.count)
			stack.count += moved
			count -= moved
		end
	end
	while count > 0 and #stacks < inventory.capacity do
		local moved = math.min(count, maxStack)
		table.insert(stacks, { id = id, count = moved })
		count -= moved
	end
	return count
end

local function countItem(inventory: Inventory, id: string): number
	local count = 0
	for _, stack in inventory.stacks do
		if stack.id == id then
			count += stack.count
		end
	end
	return count
end

local function removeItem(inventory: Inventory, id: string, count: number): boolean
	if countItem(inventory, id) < count then
		return false
	end
	local kept = {}
	for _, stack in inventory.stacks do
		if stack.id == id then
			local taken = math.min(count, stack.count)
			stack.count -= taken
			count -= taken
		end
		if stack.count > 0 then
			table.insert(kept, stack)
		end
	end
	inventory.stacks = kept
	return true
end

local function totalWeight(inventory: Inventory, items: { [string]: Item }): number
	local weight = 0
	for _, stack in inventory.stacks do
		local item = items[stack.id]
		if item then
			weight += item.weight * stack.count
		end
	end
	return weight
end

return {
	createInventory = createInventory,
	addItem = addItem,
	countItem = countItem,
	removeItem = removeItem,
	totalWeight = totalWeight,
}
