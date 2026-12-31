--!strict
export type Element = "physical" | "fire" | "ice" | "poison"
export type Hit = { element: Element, amount: number, critical: boolean? }
export type Target = {
	health: number,
	shield: number,
	armor: number,
	resistances: { [Element]: number },
	immunities: { [Element]: boolean },
}
export type Damage = { dealt: number, absorbed: number, killed: boolean }

local CRITICAL_FACTOR = 1.75
local MAX_RESISTANCE = 0.8

local function mitigate(hit: Hit, target: Target): number
	local element = hit.element
	if target.immunities[element] then
		return 0
	end
	local damage = if hit.critical then hit.amount * CRITICAL_FACTOR else hit.amount
	if element == "physical" then
		damage *= 100 / (100 + target.armor)
	end
	local resistance = math.min(target.resistances[element] or 0, MAX_RESISTANCE)
	return math.max(damage * (1 - resistance), 0)
end

local function applyHit(target: Target, hit: Hit): Damage
	local damage = mitigate(hit, target)
	local absorbed = math.min(target.shield, damage)
	local dealt = math.min(target.health, damage - absorbed)
	target.shield -= absorbed
	target.health -= dealt
	return { dealt = dealt, absorbed = absorbed, killed = target.health <= 0 }
end

local function applyHits(target: Target, hits: { Hit }): number
	local total = 0
	for _, hit in hits do
		local damage = applyHit(target, hit)
		total += damage.dealt
		if damage.killed then
			break
		end
	end
	return total
end

return { applyHit = applyHit, applyHits = applyHits }
