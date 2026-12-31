// `undefined` (or a value that may be it) returned by a function that returns a LuaTuple, which TypeScript only accepts
// with an assertion such as `as never`. roblox-ts unpacked it as a table, so that the call failed.
type Pair = LuaTuple<[number, string]>;

const pair = (): Pair => $tuple(1, "a");
function count(f: () => Pair) {
	const [a, b] = f();
	return [select("#", ...f()), a ?? "none", b ?? "none"];
}

export function asserted() {
	const nothing = undefined as never;
	const helper = (): never => undefined as never;
	return [
		count((): Pair => undefined as never),
		count((): Pair => undefined!),
		count((): Pair => undefined as unknown as Pair),
		count((): Pair => {
			return (undefined satisfies undefined) as never;
		}),
		count((): Pair => nothing),
		count((): Pair => helper()),
	];
}

export function voidCall(log: string[]) {
	const run = (): void => {
		log.push("ran");
	};
	const f = (): Pair => run() as never;
	const [a] = f();
	return [a ?? "none", ...log];
}

// known at runtime only: a stored tuple is unpacked, `undefined` is returned
export function optional(stored?: [number, string]) {
	const looseStored: unknown = stored;
	return [
		count((): Pair => stored as never),
		count((): Pair => looseStored as never),
		count((): Pair => looseStored as any),
		count((): Pair => (looseStored ?? stored ?? undefined) as never),
	];
}

export function conditional(some: boolean) {
	return [
		count((): Pair => (some ? pair() : (undefined as never))),
		count((): Pair => (some ? undefined : pair()) as never),
		count((): Pair => ((some && pair()) || undefined) as never),
	];
}

// a branch that never returns needs no check
export function never(some: boolean) {
	const f = (): Pair => (some ? pair() : error("no pair"));
	const [ok] = pcall(f);
	return ok;
}

export function inTry() {
	return count((): Pair => {
		try {
			return undefined as never;
		} catch {
			return $tuple(2, "caught");
		}
	});
}

export function optionalInTry(stored?: [number, string]) {
	return count((): Pair => {
		try {
			return stored as never;
		} catch {
			return $tuple(2, "caught");
		}
	});
}

// these say that there is a tuple: no check
export function stated(stored?: Pair) {
	return [count((): Pair => stored!), count((): Pair => stored as Pair), count((): Pair => pair() as never), count((): Pair => pair())];
}

// how an iterator of several values ends
export function iterator() {
	let i = 0;
	const read = (() => {
		i++;
		if (i > 3) return undefined as unknown as Pair;
		return $tuple(i, `v${i}`);
	}) as () => Pair;
	const log: string[] = [];
	for (const [index, value] of read as IterableFunction<Pair>) {
		log.push(`${index} ${value}`);
	}
	return log;
}
