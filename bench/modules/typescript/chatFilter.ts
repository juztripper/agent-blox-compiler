export interface FilterResult {
	readonly text: string;
	readonly blocked: number;
}

const LOOKALIKES: Record<string, string> = { "0": "o", "1": "i", "3": "e", "4": "a", "5": "s", "@": "a", $: "s" };

function normalize(word: string): string {
	const [letters] = word.lower().gsub("[01345@$]", LOOKALIKES);
	const [plain] = letters.gsub("%A", "");
	return plain;
}

export class ChatFilter {
	private readonly words = new Set<string>();
	private readonly lastMessages = new Map<number, { text: string; time: number }>();

	constructor(words: readonly string[], private readonly cooldown = 1) {
		words.forEach((word) => this.words.add(normalize(word)));
	}

	filter(text: string): FilterResult {
		let blocked = 0;
		const words = text.split(" ").map((word) => {
			if (!this.words.has(normalize(word))) return word;
			blocked++;
			return "#".rep(word.size());
		});
		return { text: words.join(" "), blocked };
	}

	canSend(userId: number, text: string, now: number): boolean {
		const last = this.lastMessages.get(userId);
		if (last && (now - last.time < this.cooldown || last.text === text)) return false;
		this.lastMessages.set(userId, { text, time: now });
		return true;
	}
}
