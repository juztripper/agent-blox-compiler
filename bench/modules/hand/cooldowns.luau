--!strict
local Cooldowns = {}
Cooldowns.__index = Cooldowns

export type Cooldowns = typeof(setmetatable({} :: {
	readyAt: { [number]: { [string]: number } },
	durations: { [string]: number },
	getTime: () -> number,
}, Cooldowns))

function Cooldowns.new(durations: { [string]: number }, getTime: () -> number): Cooldowns
	return setmetatable({ readyAt = {}, durations = durations, getTime = getTime }, Cooldowns)
end

function Cooldowns.use(self: Cooldowns, userId: number, ability: string): boolean
	if self:getRemaining(userId, ability) > 0 then
		return false
	end
	local duration = self.durations[ability]
	if not duration then
		return false
	end
	local abilities = self.readyAt[userId]
	if not abilities then
		abilities = {}
		self.readyAt[userId] = abilities
	end
	abilities[ability] = self.getTime() + duration
	return true
end

function Cooldowns.getRemaining(self: Cooldowns, userId: number, ability: string): number
	local abilities = self.readyAt[userId]
	local readyAt = abilities and abilities[ability] or 0
	return math.max(readyAt - self.getTime(), 0)
end

function Cooldowns.reduceAll(self: Cooldowns, userId: number, seconds: number)
	local abilities = self.readyAt[userId]
	if abilities then
		for ability, readyAt in abilities do
			abilities[ability] = readyAt - seconds
		end
	end
end

function Cooldowns.forget(self: Cooldowns, userId: number)
	self.readyAt[userId] = nil
end

return { Cooldowns = Cooldowns }
