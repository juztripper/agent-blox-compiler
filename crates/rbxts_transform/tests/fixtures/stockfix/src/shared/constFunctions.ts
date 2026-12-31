// `const f = () => …` is a `local function f`: it has a name in stack traces, and calls itself without a declaration
// before it.

const ownName = () => {
	const [name] = debug.info(1, "n");
	return name;
};
const later = () => below();
const below = function () {
	const [name] = debug.info(1, "n");
	return name;
};

export function names() {
	return [ownName(), later()];
}

export const factorial = (n: number): number => (n <= 1 ? 1 : n * factorial(n - 1));

export function forms() {
	const isEven = (n: number): boolean => n === 0 || isOdd(n - 1),
		isOdd = (n: number): boolean => n !== 0 && isEven(n - 1);
	const cast = ((n: number) => n + 1) as (n: number) => number;
	const count = function* (n: number): Generator<number> {
		if (n > 0) {
			yield n;
			yield* count(n - 1);
		}
	};
	const counted: number[] = [];
	for (const n of count(3)) counted.push(n);
	// a variable that changes keeps its form
	let changing = (n: number): number => (n === 0 ? 0 : changing(n - 1));
	const before = changing;
	changing = () => 9;
	return [isEven(4), isOdd(4), cast(1), ...counted, before(2)];
}

export function perRound() {
	const functions: Array<() => number> = [];
	for (const i of [1, 2, 3]) {
		const triple = (n = 3): number => (n === 0 ? 0 : i + triple(n - 1));
		functions.push(triple);
	}
	return functions.map((f) => f());
}
