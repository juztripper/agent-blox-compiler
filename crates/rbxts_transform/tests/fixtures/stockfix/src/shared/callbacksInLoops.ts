// Callbacks of list methods and the loops around them. The methods call them at once and don't keep them.

// a counter that only such callbacks use needs no copy for each round
export function countersInCallbacks(list: number[]) {
	const log: string[] = [];
	for (let i = 0; i < list.size(); i++) {
		const after = list.filter((_, index) => index > i);
		if (list.some((x) => x === i)) continue;
		log.push(`${i} ${after.reduce((sum, x) => sum + x * i, 0)} ${[...after].sort((a, b) => a * i < b * i).size()}`);
	}
	for (let i = 0; list.some((x) => x > i); i++) log.push(`${i}`);
	return log.join(", ");
}

export function counterWrittenInCallback(list: number[]) {
	let rounds = 0;
	for (let i = 0; i < 10 + list.size(); i++) {
		list.forEach((x) => (i += x));
		rounds++;
	}
	return rounds;
}

// a function that a callback makes keeps the counter of its round, and so do async callbacks and other methods
export function keptByFunctions(list: number[]) {
	const functions: Array<() => number> = [];
	const bus = {
		forEach(callback: () => number) {
			functions.push(callback);
		},
	};
	for (let i = 0; i < list.size(); i++) {
		list.forEach((x) => x > i && functions.push(() => x * 10 + i));
	}
	for (let i = 0; i < list.size(); i++) bus.forEach(() => i);
	return functions.map((f) => f()).join(" ");
}

// nobody takes what the callback of `forEach` gives, so it is a statement: `if x > 1 then table.insert(log, x) end`
export function unusedResults(list: number[]) {
	const log: number[] = [];
	const box: { items: number[]; add?: (x: number) => number } = { items: [], add: (x) => log.push(x) };
	const seen = new Set<number>();
	let total = 0;
	list.forEach((x) => x > 1 && log.push(x));
	list.forEach((x) => x > 2 || box.items.push(x));
	list.forEach((x) => (x > 1 ? (total += x) : log.push(-x)));
	list.forEach(() => total++);
	list.forEach((x) => seen.has(x) || seen.add(x));
	list.forEach((x) => box.add?.(x * 100));
	list.forEach((x) => (seen.delete(x), log.push(seen.size())));
	new Map([["a", 1]]).forEach((value, key) => key === "a" && log.push(value));
	return [log.join(" "), box.items.join(" "), total, seen.size()];
}

// the callback of another method with that name can return something that counts
export function usedResults() {
	class Bag {
		items = [1, 2, 3, 4];
		forEach(callback: (item: number) => boolean | number) {
			for (const item of this.items) {
				if (callback(item) === false) return item;
			}
			return 0;
		}
	}
	const log: number[] = [];
	return [new Bag().forEach((x) => x < 3 && log.push(x)), new Bag().forEach((x) => log.push(x)), log.join(" ")];
}

// comparisons are as short behind an assertion
export function assertedComparisons(list: number[], seen: Set<number>) {
	return [(list.indexOf(2) as number) !== -1, (seen.size() as number) > 0, (list.indexOf(2) satisfies number) + 1];
}
