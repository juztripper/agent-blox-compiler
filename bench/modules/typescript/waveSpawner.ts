export interface EnemyKind {
	readonly name: string;
	readonly cost: number;
	readonly firstWave: number;
	readonly health: number;
}

export interface Spawn {
	readonly name: string;
	readonly health: number;
	readonly delay: number;
	readonly spawnPoint: number;
}

const KINDS: readonly EnemyKind[] = [
	{ name: "Grunt", cost: 1, firstWave: 1, health: 100 },
	{ name: "Runner", cost: 2, firstWave: 2, health: 60 },
	{ name: "Brute", cost: 5, firstWave: 4, health: 400 },
	{ name: "Boss", cost: 25, firstWave: 10, health: 5000 },
];

export function planWave(wave: number, players: number, spawnPoints: number, random: () => number): Spawn[] {
	const spawns: Spawn[] = [];
	const available = KINDS.filter(({ firstWave }) => firstWave <= wave);
	const healthFactor = 1 + (wave - 1) * 0.12;
	let budget = 5 + wave * 3 * players;
	let delay = 0;

	while (budget > 0) {
		const affordable = available.filter((kind) => kind.cost <= budget);
		if (affordable.isEmpty()) break;
		const kind = affordable[math.floor(random() * affordable.size())];
		budget -= kind.cost;
		spawns.push({
			name: kind.name,
			health: math.floor(kind.health * healthFactor),
			delay,
			spawnPoint: spawns.size() % spawnPoints,
		});
		delay += math.max(0.2, 1 - wave * 0.05);
	}
	return spawns;
}

export function countByName(spawns: readonly Spawn[]): Map<string, number> {
	const counts = new Map<string, number>();
	for (const { name } of spawns) {
		counts.set(name, (counts.get(name) ?? 0) + 1);
	}
	return counts;
}
