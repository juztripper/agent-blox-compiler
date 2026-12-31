// Callbacks that become the body of their loop: rbxts-rs 0.3.1 named the loop's own variables as the program's.

// the loop's unused key hid the program's `_`
export function outerUnderscore() {
	const _ = 2;
	const kept = [1, 2, 3].filter((x) => x > _);
	const found = [1, 2].find((x) => x === _);
	const seen: number[] = [];
	new Map([["a", 1]]).forEach((v) => seen.push(_ + v));
	[10].forEach((_) => {
		[1].forEach((x) => seen.push(x + _));
	});
	return [kept.size(), found, ...seen];
}

// `_ += x` was a write to the loop's key
export function writtenUnderscore() {
	let _ = 0;
	[1, 2, 3].forEach((x) => {
		_ += x;
	});
	return _;
}

// loops in loops do not need to number the keys that nothing reads
export function nestedLoops(rows: number[][]) {
	let sum = 0;
	rows.forEach((row) => {
		row.forEach((x) => {
			sum += x;
		});
	});
	return sum;
}

// `for _k, _k in rows` lost the index
export function itemNamedAsKey() {
	const _k_1 = 100;
	return [
		[7, 8].map((_k, i) => i)[1],
		[10, 20].map((_k) => _k * 2)[1],
		[10, 20].findIndex((_i) => _i === 20),
		[5, 6].find((_i, n) => n === 1),
		[10, 20].filter((_k, i) => i === 1)[0],
		[10, 20].every((_k, i) => i < 2),
		[1, 2].map((_k_1, _k) => _k_1 * _k)[1],
		[1, 2].map((_k, i) => _k * i + _k_1)[1],
	];
}

// a level counts the functions on the stack, so the callback has to stay one: without it, the error has no position
export function errorLevel() {
	const [, message] = pcall(() =>
		[1].forEach((x) => {
			if (x === 1) error("bad", 2);
		}),
	);
	return (message as string).match("^.+:%d+: bad$")[0] !== undefined;
}

// `reduce`: the first parameter is the result itself, unless a function keeps it or something else has its name
export function reduced(list: ReadonlyArray<number>) {
	const total = list.reduce((sum, x) => sum + x, 0);
	const largest = list.reduce((a, b) => math.max(a, b));
	const byIndex = list.reduce((sum, x, i) => {
		sum += x * i;
		return sum;
	}, 0);
	const counts = list.reduce((map, x) => {
		map.set(x, (map.get(x) ?? 0) + 1);
		return map;
	}, new Map<number, number>());
	const kept: Array<() => number> = [];
	list.reduce((sum, x) => {
		kept.push(() => sum);
		return sum + x;
	}, 0);
	const nested = list.reduce((sum, x) => sum + list.reduce((sum, y) => sum + y * x, 0), 0);
	return [total, largest, byIndex, counts.get(2), ...kept.map((read) => read()), nested];
}

// a name for what the callback doesn't use is no name for what `filter` does
export function firstTwo(list: ReadonlyArray<number>) {
	return list.filter((_, i) => i < 2);
}

// the loop of `map` fills the map or set itself
export function filled(list: ReadonlyArray<number>) {
	const squares = new Map(list.map((x) => [x, x * x]));
	const places = new Map(list.map((x, i) => [`n${x}`, i] as const));
	const halves = new Set(list.map((x) => x / 2));
	const doubled = (x: number): [number, number] => [x, x * 2];
	const byFunction = new Map(list.map(doubled));
	return [squares.get(3), places.get("n4"), halves.has(1.5), halves.size(), byFunction.get(4)];
}
