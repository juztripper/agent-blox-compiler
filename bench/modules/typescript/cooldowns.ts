export class Cooldowns {
	private readonly readyAt = new Map<number, Map<string, number>>();

	constructor(private readonly durations: ReadonlyMap<string, number>, private readonly getTime: () => number) {}

	use(userId: number, ability: string): boolean {
		if (this.getRemaining(userId, ability) > 0) return false;
		const duration = this.durations.get(ability);
		if (duration === undefined) return false;
		let abilities = this.readyAt.get(userId);
		if (abilities === undefined) {
			abilities = new Map();
			this.readyAt.set(userId, abilities);
		}
		abilities.set(ability, this.getTime() + duration);
		return true;
	}

	getRemaining(userId: number, ability: string): number {
		const readyAt = this.readyAt.get(userId)?.get(ability) ?? 0;
		return math.max(readyAt - this.getTime(), 0);
	}

	reduceAll(userId: number, seconds: number): void {
		const abilities = this.readyAt.get(userId);
		if (!abilities) return;
		for (const [ability, readyAt] of abilities) {
			abilities.set(ability, readyAt - seconds);
		}
	}

	forget(userId: number): void {
		this.readyAt.delete(userId);
	}
}
