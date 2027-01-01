// The draft of an immutable state (immut, deep-charm) is an empty table with a metatable: its values come from `__iter`,
// `__len` and `__index`. What asks the table itself, such as `table.maxn` and `next`, says that there are none.
declare function setmetatable<T extends object>(value: T, metatable: object): T;

function draftOf<T extends object>(state: T): T {
	const metatable = {
		__index: state,
		__len: () => (state as unknown as unknown[]).size(),
		__iter: () => $tuple(next, state),
	};
	return setmetatable({}, metatable as never) as T;
}

interface Line {
	price: number;
}
const halve = (line: Line) => (line.price /= 2);
const listeners = new Set<(price: number) => void>();
function tell(price: number) {
	listeners.forEach((listener) => listener(price));
	return price;
}

export function lists() {
	const lines = draftOf([{ price: 100 }, { price: 50 }]);
	let told = 0;
	listeners.add((price) => (told += price));
	lines.forEach((line) => tell(line.price));
	lines.forEach(halve);
	return [
		told,
		lines.map((line) => tell(line.price)),
		lines.filter((line) => tell(line.price) > 30).size(),
		lines.some((line) => tell(line.price) > 30),
		lines.every((line) => tell(line.price) > 30),
		lines.findIndex((line) => tell(line.price) === 25),
		new Set(lines.map((line) => tell(line.price))).has(25),
		new Map(lines.map((line) => [tell(line.price), true])).has(50),
	];
}

export function sizes() {
	const players = draftOf(new Map([["ann", 1]]));
	const nobody = draftOf(new Set<string>());
	const answers = [players.size() > 0, players.size() === 0, 1 > players.size(), nobody.size() !== 0, nobody.size() < 1];
	if (players.size() > 0 && nobody.size() === 0) answers.push(true);
	return answers;
}
