// What a pattern takes apart is called after its type, and names that are read one after the other share a line.
interface Item {
	id: string;
	count: number;
	stats: { hp: number; armor?: number };
	größe: { width: number };
}
type UIProps = { title: string; order?: number };
type Pair = [number, number];
interface Place {
	positionAcross: number;
	positionUpwards: number;
	positionForward: number;
	rotationAround: number;
}

const item: Item = { id: "sword", count: 3, stats: { hp: 10 }, größe: { width: 2 } };

export function named({ id, count }: Item, { title }: UIProps, { count: other }: Readonly<Item>, [a, b]: Pair) {
	return [id, count, title, other, a, b];
}

export function unnamed({ x, y }: { x: number; y: number }, [first]: string[], { hp }: Item["stats"]) {
	return [x, y, first, hp];
}

export function nested({ stats: { hp, armor = hp }, größe: { width }, count }: Item) {
	return [hp, armor, width, count];
}

export function long({ positionAcross, positionUpwards, positionForward, rotationAround }: Place) {
	return positionAcross + positionUpwards + positionForward + rotationAround;
}

export function defaults() {
	const changing: { a?: number; b: number; c: number; d: number } = { b: 1, c: 2, d: 3 };
	const change = () => {
		changing.b = 10;
		changing.c = 20;
		return 0;
	};
	// `b` is read before the default changes it, `c` and `d` after
	const { b, a = change(), c, d } = changing;
	return [a, b, c, d];
}

export function variables() {
	const get = () => item;
	const { id, count } = item;
	const { id: again, stats } = get();
	const [x, y] = [[1, 2], [3]][0];
	let total = 0;
	for (const { count: each, stats: { hp } } of [item, get()]) {
		total += each * hp;
	}
	return [id, count, again, stats.hp, x, y, total];
}

export const run = () => [
	...named(item, { title: "Shop" }, item, [1, 2]),
	...unnamed({ x: 1, y: 2 }, ["a"], { hp: 5 }),
	...nested(item),
];
