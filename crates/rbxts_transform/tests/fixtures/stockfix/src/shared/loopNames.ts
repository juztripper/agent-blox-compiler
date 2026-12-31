// A loop variable whose name hides a global that the compiled code calls. roblox-ts checks the names of other
// variables, but not of an optimized `for` loop and of `for (const [k, v] of map)`: `push` used the variable as `table`.
export function optimized() {
	const list: number[] = [];
	for (let table = 0; table < 3; table++) {
		list.push(table);
	}
	return list;
}

export function mapped() {
	const list: string[] = [];
	for (const [string, table] of new Map([["a", 1]])) {
		list.push(`${string}${table}`.upper());
	}
	return list;
}

export function matched() {
	const list: string[] = [];
	for (const [table] of "a b".gmatch("%a")) {
		list.push(table as string);
	}
	return list;
}

// next to a name that the temporary could take, captured, nested, and with a default that reads the other name
export function uses() {
	const _type = 5;
	const read: Array<() => string> = [];
	for (const [type, next = type] of new Map<string, string>([["a", "b"]])) {
		for (let next = 1; next < 3; next++) {
			read.push(() => `${type}${next}${_type}`);
		}
		read.push(() => next);
	}
	return read.map((f) => f());
}
