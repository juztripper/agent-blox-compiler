--!strict
export type Projectile = {
	position: Vector3,
	velocity: Vector3,
	age: number,
	lifetime: number,
	drag: number,
}

local GRAVITY = Vector3.new(0, -50, 0)

local Projectiles = {}

function Projectiles.spawnProjectile(position: Vector3, velocity: Vector3, lifetime: number): Projectile
	return { position = position, velocity = velocity, age = 0, lifetime = lifetime, drag = 0.1 }
end

-- Moves every projectile and removes the ones that are too old or below the ground.
function Projectiles.updateProjectiles(projectiles: { Projectile }, dt: number): number
	local removed = 0
	for i = #projectiles, 1, -1 do
		local projectile = projectiles[i]
		projectile.age += dt
		local velocity = (projectile.velocity + GRAVITY * dt) * (1 - projectile.drag * dt)
		local position = projectile.position + velocity * dt
		if projectile.age >= projectile.lifetime or position.Y < 0 then
			local last = #projectiles
			projectiles[i] = projectiles[last]
			projectiles[last] = nil
			removed += 1
		else
			projectile.velocity = velocity
			projectile.position = position
		end
	end
	return removed
end

function Projectiles.findHits(projectiles: { Projectile }, center: Vector3, radius: number): { Projectile }
	local hits = {}
	for _, projectile in projectiles do
		if (projectile.position - center).Magnitude <= radius then
			table.insert(hits, projectile)
		end
	end
	return hits
end

return Projectiles
