// Comparisons that Luau has a shorter form for: `not (a == b)`, `size()` with 0, `indexOf` with -1.
export function sizes(map: Map<string, number>, set: ReadonlySet<number>) {
	return [
		map.size() > 0,
		map.size() === 0,
		0 !== set.size(),
		set.size() < 1,
		!(set.size() >= 1),
		map.size() > 1,
		0 > map.size(),
	];
}

export function positions(list: number[], value: number) {
	return [
		list.indexOf(value) !== -1,
		list.indexOf(value) === -1,
		list.indexOf(value) >= 0,
		-1 < list.indexOf(value),
		list.indexOf(value) > 0,
	];
}

export function sums(list: number[], value: number) {
	return [list.indexOf(value) + 1, list.indexOf(value) - 1, list.indexOf(value) + 3, list.indexOf(value) + 0.5];
}

// `not (a < b)` is not `a >= b`: nothing compares with NaN
export function opposites(map: Map<string, number>, list: number[], nan: number) {
	return [!map.has("a"), !list.isEmpty(), !list.includes(3), !(nan === nan), !(nan !== nan), !(nan < 1), !(nan >= 1)];
}

export function drain(map: Map<string, number>) {
	let steps = 0;
	while (map.size() > 0) {
		for (const [key] of map) {
			map.delete(key);
			break;
		}
		steps++;
	}
	return steps;
}

export function predicates(list: number[]) {
	const isLarge = (value: number) => {
		if (value > 1) return true;
	};
	const unsure = (value: number) => (value > 1 ? 1 : undefined) as unknown;
	return [
		list.filter(isLarge).size(),
		list.find(isLarge)!,
		list.findIndex(isLarge),
		list.filter(unsure as never).size(),
		list.filter((value) => value as unknown as boolean).size(),
		list.every((value) => value === 1),
	];
}
