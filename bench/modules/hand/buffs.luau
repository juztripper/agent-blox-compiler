--!strict
export type Stat = "speed" | "damage" | "defense"
export type Buff = { id: string, stat: Stat, factor: number, stacks: number, expiresAt: number }

local BuffList = {}
BuffList.__index = BuffList

export type BuffList = typeof(setmetatable({} :: { buffs: { Buff }, onExpire: ((buff: Buff) -> ())? }, BuffList))

function BuffList.new(onExpire: ((buff: Buff) -> ())?): BuffList
	return setmetatable({ buffs = {}, onExpire = onExpire }, BuffList)
end

function BuffList.apply(self: BuffList, buff: Buff, maxStacks: number?)
	local buffs, id = self.buffs, buff.id
	for i, other in buffs do
		if other.id == id then
			local stacked = table.clone(buff)
			stacked.stacks = math.min(other.stacks + buff.stacks, maxStacks or 3)
			buffs[i] = stacked
			return
		end
	end
	table.insert(buffs, buff)
end

function BuffList.update(self: BuffList, now: number)
	local kept, onExpire = {}, self.onExpire
	for _, buff in self.buffs do
		if buff.expiresAt > now then
			table.insert(kept, buff)
		elseif onExpire then
			onExpire(buff)
		end
	end
	self.buffs = kept
end

function BuffList.getFactor(self: BuffList, stat: Stat): number
	local factor = 1
	for _, buff in self.buffs do
		if buff.stat == stat then
			factor *= 1 + buff.factor * buff.stacks
		end
	end
	return factor
end

function BuffList.size(self: BuffList): number
	return #self.buffs
end

return { BuffList = BuffList }
