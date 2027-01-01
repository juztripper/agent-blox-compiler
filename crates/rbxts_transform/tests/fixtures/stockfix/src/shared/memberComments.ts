// Comments of class members are kept. roblox-ts only keeps those of statements.
export class Shop {
	/** What it sells. */
	readonly items = new Array<string>();
	// no value, no comment
	owner?: string;
	/** How many there are. */
	static count = 0;

	/** Opens the shop. */
	constructor(first: string) {
		// the first item
		this.items.push(first);
		// open now
	}

	// an overload
	add(item: string): number;
	/**
	 * Adds an item.
	 * @returns how many it has
	 */
	add(item: string) {
		return this.items.push(item);
	}

	// all shops
	static {
		Shop.count += 1;
	}
	// after the last member
}

export function use() {
	return [new Shop("a").add("b"), Shop.count];
}
