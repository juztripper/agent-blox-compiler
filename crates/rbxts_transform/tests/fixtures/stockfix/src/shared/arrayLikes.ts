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
