// `index in list` is about the element that `list[index]` is, where roblox-ts asks Luau for the one before it.
export function lists() {
	const list = [1, 2, 3];
	let i = 2;
	const next = () => ++i;
	const has = <T extends defined>(values: ReadonlyArray<T>, index: number) => index in values;
	const missing = (values?: number[]) => values && 0 in values;
	return [0 in list, i in list, 3 in list, i - 1 in list, next() in list, has(["a"], 0), has(["a"], 1), missing([1])];
}

export function records() {
	const record: Record<string | number, number> = { [0]: 1, x: 1 };
	return [0 in record, 1 in record, "x" in record];
}

// types of `@rbxts/types` that are tables can be spread
export function response(answer: RequestAsyncResponse) {
	const { Body, ...rest } = answer;
	return { ...rest, Body: `${Body}!` };
}
