// A table stays in one piece when a field needs statements first, unless they could change the fields before it. A key
// that is written as it is needs no variable. roblox-ts filled the table field by field, through `_object[_left]`.
export function inOnePiece(list: number[], next?: { id: number }) {
	const name = "a";
	return { name, ids: list.map(value => value + 1), "a-b": next?.id, 3: next?.id ?? 4, nested: { id: next?.id, last: 5 } };
}

export function inOrder() {
	const log: string[] = [];
	const say = (word: string) => {
		log.push(word);
		return word;
	};
	let count = 0;
	const increment = () => ++count;
	const nothing = undefined as { id: string } | undefined;
	const made = {
		a: say("a"),
		b: nothing?.id ?? say("b"),
		before: count,
		counted: count++,
		after: count,
		list: [increment()].map(value => value * 10),
		last: count,
		c: say("c"),
	};
	return [log.join(""), made.before, made.counted, made.after, made.list[0], made.last];
}

export function computedKeys() {
	let key = "x";
	const made: Record<string, number> = { [key]: 1, [(key = "y")]: 2, [`${key}2`]: [3].map(value => value)[0], ...{ z: 4 }, z: [5].size() };
	return made;
}
