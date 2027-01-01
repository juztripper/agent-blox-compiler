export interface Entry {
	readonly userId: number;
	readonly name: string;
	readonly score: number;
	readonly updatedAt: number;
}

export interface Row {
	readonly rank: number;
	readonly name: string;
	readonly score: string;
	readonly isLocal: boolean;
}

function compare(a: Entry, b: Entry): boolean {
	if (a.score !== b.score) return a.score > b.score;
	return a.updatedAt < b.updatedAt;
}

export function getRows(entries: ReadonlyMap<number, Entry>, limit: number, localUserId: number): Row[] {
	const sorted: Entry[] = [];
	entries.forEach((entry) => sorted.push(entry));
	sorted.sort(compare);

	const rows = sorted
		.filter((_, index) => index < limit)
		.map(({ userId, name, score }, index) => ({
			rank: index + 1,
			name,
			score: tostring(score),
			isLocal: userId === localUserId,
		}));

	const localRank = sorted.findIndex((entry) => entry.userId === localUserId);
	if (localRank >= limit) {
		const { name, score } = sorted[localRank];
		rows.push({ rank: localRank + 1, name, score: tostring(score), isLocal: true });
	}
	return rows;
}
