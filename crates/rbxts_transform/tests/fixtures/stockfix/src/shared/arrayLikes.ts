// `ArrayLike` is an array whose methods nobody needs: roblox-ts did not add 1 to its indexes.
function last<T extends ArrayLike<number>>(list: T) {
	return list[list.size() - 1];
}

export function reads(list: ArrayLike<number>, i: number) {
	const { 0: first, 1: second } = list;
	let sum = 0;
	for (let k = 0; k < list.size(); k++) sum += list[k];
	return [list[0], list[i], first, second, last(list), sum, (list as ArrayLike<number> | undefined)?.[0]];
}

// a field that a type adds to an array is no index: roblox-ts added 1 to its name
export function named() {
	const list = [1, 2] as number[] & { label?: string };
	const key = "label" as const;
	list["label"] = "a";
	list[key] = `${list["label"]}b`;
	const { ["label"]: label } = list;
	const before = [list[0], list["label"], label];
	delete list["label"];
	return [...before, list[key] ?? "none"];
}

// an index can be written as text
export function indexesAsText() {
	const list = [5, 6, 7];
	const last = "2" as const;
	const either: "0" | "1" = list.size() > 2 ? "1" : "0";
	const { "1": second } = list;
	list["0"] += 10;
	let third = 0;
	[...{ 0: list[1], "2": third }] = [1, 2, 3];
	return [list["0"], second, list[last], list[either], third];
}
