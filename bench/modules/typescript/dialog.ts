export interface Choice {
	readonly text: string;
	readonly next?: string;
	readonly requires?: { readonly flag?: string; readonly coins?: number };
	readonly sets?: string;
}

export interface Line {
	readonly speaker: string;
	readonly text: string;
	readonly choices: readonly Choice[];
}

export interface Context {
	readonly playerName: string;
	coins: number;
	readonly flags: Set<string>;
}

export type DialogTree = Readonly<Record<string, Line>>;

export class Dialog {
	private current: string | undefined;

	constructor(private readonly tree: DialogTree, private readonly context: Context, start = "start") {
		this.current = start;
	}

	private isAvailable = (choice: Choice): boolean => {
		const flag = choice.requires?.flag;
		if (flag !== undefined && !this.context.flags.has(flag)) return false;
		return this.context.coins >= (choice.requires?.coins ?? 0);
	};

	getLine(): { speaker: string; text: string; choices: string[] } | undefined {
		if (this.current === undefined) return undefined;
		const { speaker, text, choices } = this.tree[this.current];
		const [filled] = text.gsub("{name}", this.context.playerName);
		return { speaker, text: filled, choices: choices.filter(this.isAvailable).map((choice) => choice.text) };
	}

	choose(index: number): boolean {
		if (this.current === undefined) return false;
		const choice = this.tree[this.current].choices.filter(this.isAvailable)[index];
		if (!choice) return false;
		if (choice.requires?.coins !== undefined) this.context.coins -= choice.requires.coins;
		if (choice.sets !== undefined) this.context.flags.add(choice.sets);
		this.current = choice.next;
		return true;
	}

	isOver(): boolean {
		return this.current === undefined;
	}
}
