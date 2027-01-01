--!strict
export type EnemyKind = { name: string, cost: number, firstWave: number, health: number }
export type Spawn = { name: string, health: number, delay: number, spawnPoint: number }

local KINDS: { EnemyKind } = {
	{ name = "Grunt", cost = 1, firstWave = 1, health = 100 },
	{ name = "Runner", cost = 2, firstWave = 2, health = 60 },
	{ name = "Brute", cost = 5, firstWave = 4, health = 400 },
	{ name = "Boss", cost = 25, firstWave = 10, health = 5000 },
}

local WaveSpawner = {}

function WaveSpawner.planWave(wave: number, players: number, spawnPoints: number, random: () -> number): { Spawn }
	local spawns: { Spawn } = {}
	local healthFactor = 1 + (wave - 1) * 0.12
	local budget = 5 + wave * 3 * players
	local delay = 0

	while budget > 0 do
		local affordable: { EnemyKind } = {}
		for _, kind in KINDS do
			if kind.firstWave <= wave and kind.cost <= budget then
				table.insert(affordable, kind)
			end
		end
		if #affordable == 0 then
			break
		end
		local kind = affordable[math.floor(random() * #affordable) + 1]
		budget -= kind.cost
		table.insert(spawns, {
			name = kind.name,
			health = math.floor(kind.health * healthFactor),
			delay = delay,
			spawnPoint = #spawns % spawnPoints,
		})
		delay += math.max(0.2, 1 - wave * 0.05)
	end
	return spawns
end

function WaveSpawner.countByName(spawns: { Spawn }): { [string]: number }
	local counts: { [string]: number } = {}
	for _, spawn in spawns do
		local name = spawn.name
		counts[name] = (counts[name] or 0) + 1
	end
	return counts
end

return WaveSpawner
