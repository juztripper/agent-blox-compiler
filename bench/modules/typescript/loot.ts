export interface LootEntry {
	readonly item: string;
	readonly weight: number;
	readonly min?: number;
	readonly max?: number;
}

export interface Drop {
	readonly item: string;
	readonly count: number;
}

export function pickWeighted(entries: readonly LootEntry[], roll: number): LootEntry {
	const total = entries.reduce((sum, entry) => sum + entry.weight, 0);
	let left = roll * total;
	for (const entry of entries) {
		left -= entry.weight;
		if (left < 0) return entry;
	}
	return entries[entries.size() - 1];
}

export function rollLoot(entries: readonly LootEntry[], rolls: number, luck: number, random: () => number): Drop[] {
	const boosted = entries.map((entry) => ({ ...entry, weight: entry.weight < 10 ? entry.weight * luck : entry.weight }));
	const drops = new Map<string, number>();
	for (let i = 0; i < rolls; i++) {
		const { item, min = 1, max = min } = pickWeighted(boosted, random());
		const count = min + math.floor(random() * (max - min + 1));
		drops.set(item, (drops.get(item) ?? 0) + count);
	}
	const result: Drop[] = [];
	for (const [item, count] of drops) result.push({ item, count });
	return result.sort((a, b) => a.item < b.item);
}
