export interface Transaction {
	readonly userId: number;
	readonly source: string;
	readonly amount: number;
	readonly time: number;
}

export interface SourceReport {
	readonly source: string;
	earned: number;
	spent: number;
	count: number;
}

export interface Report {
	readonly net: number;
	readonly players: number;
	readonly median: number;
	readonly sources: readonly SourceReport[];
}

function median(values: readonly number[]): number {
	if (values.isEmpty()) return 0;
	const sorted = [...values].sort();
	const middle = math.floor(sorted.size() / 2);
	return sorted.size() % 2 === 0 ? (sorted[middle - 1] + sorted[middle]) / 2 : sorted[middle];
}

export function createReport(transactions: readonly Transaction[], since: number): Report {
	const recent = transactions.filter(({ time }) => time >= since);
	const sources = new Map<string, SourceReport>();
	const players = new Set<number>();
	for (const { userId, source, amount } of recent) {
		players.add(userId);
		const report = sources.get(source) ?? { source, earned: 0, spent: 0, count: 0 };
		if (amount >= 0) report.earned += amount;
		else report.spent -= amount;
		report.count++;
		sources.set(source, report);
	}
	const sorted: SourceReport[] = [];
	sources.forEach((report) => sorted.push(report));
	return {
		net: recent.reduce((sum, { amount }) => sum + amount, 0),
		players: players.size(),
		median: median(recent.map(({ amount }) => amount)),
		sources: sorted.sort((a, b) => a.earned - a.spent > b.earned - b.spent),
	};
}

export function toText({ net, players, sources }: Report): string {
	const lines = [`net ${net} from ${players} players`];
	for (const [i, { source, earned, spent }] of ipairs(sources)) {
		lines.push(`${i}. ${source}: +${earned} -${spent}`);
	}
	return lines.join("\n");
}
