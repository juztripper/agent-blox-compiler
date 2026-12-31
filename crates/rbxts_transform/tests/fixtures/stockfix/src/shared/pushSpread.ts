// `list.push(...values)`: roblox-ts refuses a spread in a macro's arguments.
declare function pair(): LuaTuple<[number, number]>;

export function pushes(values: number[]) {
	const list = [1];
	list.push(...values);
	const size = list.push(0, ...values, 9);
	list.push(...pair(), ...new Set([7]));
	list.push(...new Set([8]));
	return [size, ...list];
}

export function unshifts(values: number[]) {
	const list = [1];
	list.unshift(...values);
	const size = list.unshift(0, ...values);
	return [size, ...list];
}

export function ontoItself() {
	const list = [1, 2];
	list.push(...list);
	list.push(5, ...list);
	const other = [1, 2, 3];
	other.unshift(...other);
	return [list.join(""), other.join("")];
}

export function order() {
	const log: string[] = [];
	let list = [1];
	const old = list;
	const receiver = () => {
		log.push("list");
		return list;
	};
	const values = (n: number) => {
		log.push(`${n}`);
		list.push(n);
		list = [];
		return [n, n];
	};
	receiver().push(...values(2));
	receiver().push(3, ...values(4), ...values(5));
	return [old.join(""), list.join(""), log.join(" ")];
}

export function withoutList(list?: number[]) {
	return [list?.push(...[1, 2]), list?.size()];
}

export class Bag {
	private items = [1];

	public add(...items: number[]) {
		return this.items.push(...items);
	}

	public addTwice() {
		return this.items.push(...this.items);
	}
}

export function flattened(lists: number[][]) {
	const all: number[] = [];
	lists.forEach((list) => all.push(...list));
	return [...all, new Bag().add(2, 3), new Bag().addTwice()];
}
