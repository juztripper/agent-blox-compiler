export interface Ticket {
	readonly userId: number;
	readonly rating: number;
	readonly region: string;
	readonly queuedAt: number;
}

export interface Match {
	readonly region: string;
	readonly players: readonly number[];
	readonly averageRating: number;
}

const BASE_SPREAD = 100;
const SPREAD_PER_SECOND = 10;

const allowedSpread = (ticket: Ticket, now: number) => BASE_SPREAD + (now - ticket.queuedAt) * SPREAD_PER_SECOND;

function groupByRegion(tickets: readonly Ticket[]): Map<string, Ticket[]> {
	const regions = new Map<string, Ticket[]>();
	for (const ticket of tickets) {
		const group = regions.get(ticket.region);
		if (group) group.push(ticket);
		else regions.set(ticket.region, [ticket]);
	}
	return regions;
}

export function findMatches(tickets: readonly Ticket[], teamSize: number, now: number): Match[] {
	const matches: Match[] = [];
	for (const [region, group] of groupByRegion(tickets)) {
		group.sort((a, b) => a.rating < b.rating);
		let start = 0;
		while (start + teamSize <= group.size()) {
			const lowest = group[start];
			const highest = group[start + teamSize - 1];
			const spread = math.min(allowedSpread(lowest, now), allowedSpread(highest, now));
			if (highest.rating - lowest.rating > spread) {
				start++;
				continue;
			}
			const players: number[] = [];
			let ratings = 0;
			for (let i = start; i < start + teamSize; i++) {
				players.push(group[i].userId);
				ratings += group[i].rating;
			}
			matches.push({ region, players, averageRating: ratings / teamSize });
			start += teamSize;
		}
	}
	return matches;
}
