--!strict
export type LootEntry = { item: string, weight: number, min: number?, max: number? }
export type Drop = { item: string, count: number }

local function pickWeighted(entries: { LootEntry }, roll: number): LootEntry
	local total = 0
	for _, entry in entries do
		total += entry.weight
	end
	local left = roll * total
	for _, entry in entries do
		left -= entry.weight
		if left < 0 then
			return entry
		end
	end
	return entries[#entries]
end

local function rollLoot(entries: { LootEntry }, rolls: number, luck: number, random: () -> number): { Drop }
	local boosted: { LootEntry } = table.create(#entries) :: any
	for i, entry in entries do
		local copy = table.clone(entry)
		if copy.weight < 10 then
			copy.weight *= luck
		end
		boosted[i] = copy
	end
	local drops: { [string]: number } = {}
	for _ = 1, rolls do
		local entry = pickWeighted(boosted, random())
		local min = entry.min or 1
		local max = entry.max or min
		local count = min + math.floor(random() * (max - min + 1))
		local item = entry.item
		drops[item] = (drops[item] or 0) + count
	end
	local result: { Drop } = {}
	for item, count in drops do
		table.insert(result, { item = item, count = count })
	end
	table.sort(result, function(a: Drop, b: Drop)
		return a.item < b.item
	end)
	return result
end

return { pickWeighted = pickWeighted, rollLoot = rollLoot }
