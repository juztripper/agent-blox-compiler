export interface Projectile {
	position: Vector3;
	velocity: Vector3;
	age: number;
	readonly lifetime: number;
	readonly drag: number;
}

const GRAVITY = new Vector3(0, -50, 0);

export function spawnProjectile(position: Vector3, velocity: Vector3, lifetime: number): Projectile {
	return { position, velocity, age: 0, lifetime, drag: 0.1 };
}

/** Moves every projectile and removes the ones that are too old or below the ground. */
export function updateProjectiles(projectiles: Projectile[], dt: number): number {
	let removed = 0;
	for (let i = projectiles.size() - 1; i >= 0; i--) {
		const projectile = projectiles[i];
		projectile.age += dt;
		const velocity = projectile.velocity.add(GRAVITY.mul(dt)).mul(1 - projectile.drag * dt);
		const position = projectile.position.add(velocity.mul(dt));
		if (projectile.age >= projectile.lifetime || position.Y < 0) {
			projectiles.unorderedRemove(i);
			removed++;
			continue;
		}
		projectile.velocity = velocity;
		projectile.position = position;
	}
	return removed;
}

export function findHits(projectiles: readonly Projectile[], center: Vector3, radius: number): Projectile[] {
	return projectiles.filter(({ position }) => position.sub(center).Magnitude <= radius);
}
