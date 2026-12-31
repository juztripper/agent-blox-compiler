// Luau code whose typings say that it returns, or takes from a callback, one value or several (jecs, charm, vide, sift):
// roblox-ts 3.0.0 compiled these, its master refuses them.

type Flatten<T extends unknown[]> = T extends [infer U] ? U : LuaTuple<T>;

declare const world: { get<T extends unknown[]>(...values: T): Flatten<T> };
declare function read<T extends unknown[]>(...values: T): Flatten<T>;
declare function mapEntries<VO, KO>(
	entries: Record<string, number>,
	mapper: (value: number, key: string) => LuaTuple<[VO, KO]> | VO | undefined,
): Array<VO | KO | "none">;

export function severalResults() {
	const one = world.get(1);
	const [a, b, c] = world.get(2, "x", true);
	let d: number;
	let e: number;
	[d, e] = read(3, 4);
	const stored = read(5, 6);
	return [one, a, b, c, d, e, stored.size(), read(7, 8)[1], ...read(9, 10)];
}

export function optionalReceiver() {
	const maybe = world as typeof world | undefined;
	const pair = maybe?.get(1, 2);
	return pair!.size();
}

const named = (value: number, key: string) => $tuple(value * 2, key);

export function severalResultsOfACallback() {
	return [
		mapEntries({ a: 1 }, (value, key) => $tuple(value, key + "!")),
		mapEntries({ a: 1 }, named),
		mapEntries({ a: 1 }, (value) => value),
	];
}

export function eitherResultOfACallback(limit: number) {
	return mapEntries({ a: 1 }, (value, key) => {
		if (value > limit) return $tuple(value, key);
		if (value === limit) return value;
	});
}
