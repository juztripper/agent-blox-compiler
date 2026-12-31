export type Stat = "speed" | "damage" | "defense";

export interface Buff {
	readonly id: string;
	readonly stat: Stat;
	readonly factor: number;
	readonly stacks: number;
	readonly expiresAt: number;
}

export class BuffList {
	private buffs: Buff[] = [];

	constructor(private readonly onExpire?: (buff: Buff) => void) {}

	apply(buff: Buff, maxStacks = 3): void {
		const index = this.buffs.findIndex(({ id }) => id === buff.id);
		if (index === -1) {
			this.buffs.push(buff);
			return;
		}
		const stacks = math.min(this.buffs[index].stacks + buff.stacks, maxStacks);
		this.buffs[index] = { ...buff, stacks };
	}

	update(now: number): void {
		this.buffs = this.buffs.filter((buff) => {
			if (buff.expiresAt > now) return true;
			this.onExpire?.(buff);
			return false;
		});
	}

	getFactor(stat: Stat): number {
		let factor = 1;
		for (const buff of this.buffs) {
			if (buff.stat === stat) factor *= 1 + buff.factor * buff.stacks;
		}
		return factor;
	}

	size(): number {
		return this.buffs.size();
	}
}
