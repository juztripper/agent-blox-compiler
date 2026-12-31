// A function that ends without `return` gives no value, not `nil`, which Luau's functions count: `table.insert(a, f())`
// failed when an assertion hid it.
const some = (x?: number) => {
	if (x !== undefined) return x;
};

export function pushed() {
	const list: number[] = [];
	list.push(some(1)!);
	list.push(some() as number);
	list.push(some(2)!, some() as unknown as number, (some(3) as number)!);
	return list;
}

export function compared() {
	return [[1].includes(some()!), tostring(some()!), tostring(some() as number), typeIs(some()!, "nil")];
}

export function returned() {
	const pair = () => $tuple(1, some()!);
	return select("#", ...pair());
}
