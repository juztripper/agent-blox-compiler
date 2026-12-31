// Arrays start at 1 in Luau, and other objects have the keys that they are given.
export function uses(value: number[] | { [n: number]: number }, one: number[] | readonly number[] | undefined) {
	print(one![0]);
	print(value[1]);
	value[1] = 5;
	delete value[2];
	const { 0: first } = value;
	print(first, (value as typeof value | undefined)?.[0], (value as number[])[0]);
}
