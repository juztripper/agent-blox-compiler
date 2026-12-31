// `yield*` over values that have no `next` in Luau: lists, sets, maps, strings and iterable functions. roblox-ts called
// that `next` anyway, and for a string literal the file didn't even load.
export function list() {
	function* numbers(more: ReadonlyArray<number>) {
		yield* [1, 2];
		yield* more;
	}
	return [...numbers([3])];
}

export function set() {
	function* values() {
		yield* new Set([4]);
	}
	return [...values()];
}

export function map() {
	function* entries() {
		yield* new Map([["a", 1]]);
	}
	return [...entries()];
}

export function characters() {
	function* each(text: string) {
		yield* "aé";
		yield* text;
	}
	return [...each("bc")];
}

export function iterableFunction() {
	let i = 0;
	const read = (() => (i < 3 ? (i += 1) : undefined)) as unknown as IterableFunction<number>;
	function* numbers() {
		yield* read;
	}
	return [...numbers()];
}

// the operand is read once, the list as it is when each value is asked for, and the expression has no value
export function order() {
	const log: string[] = [];
	const source = [1, 2];
	const read = () => {
		log.push("read");
		return source;
	};
	function* numbers() {
		const result: unknown = yield* read();
		log.push(tostring(result));
	}
	for (const x of numbers()) {
		log.push(`${x}`);
		if (x === 2) source.push(3);
	}
	return log;
}

export function branches() {
	function* numbers(first: boolean) {
		yield* first ? [1, 2] : [3];
	}
	return [...numbers(true), ...numbers(false)];
}

interface Tree {
	value: number;
	children: Tree[];
}

export function generators() {
	function* walk(tree: Tree): Generator<number> {
		yield tree.value;
		for (const child of tree.children) yield* walk(child);
	}
	return [...walk({ value: 1, children: [{ value: 2, children: [{ value: 3, children: [] }] }, { value: 4, children: [] }] })];
}

// a parameter of type `Iterable` can only be something with a `next`
export function iterable() {
	function* two() {
		yield 1;
		yield 2;
	}
	function* all(values: Iterable<number>) {
		yield* values;
	}
	return [...all(two())];
}

// `next()` without a value gives the `yield` the value `undefined`, not nothing, which `tostring` and others refuse
export function nothingSent() {
	const log: string[] = [];
	function* numbers(): Generator<number, void, string | undefined> {
		log.push(tostring(yield 1));
		log.push(tostring(yield 2));
	}
	for (const x of numbers()) log.push(`${x}`);
	const byHand = numbers();
	byHand.next();
	byHand.next("sent");
	byHand.next();
	return log;
}
