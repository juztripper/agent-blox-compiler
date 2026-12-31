// The initializers of a class's properties are written into its constructor, where they read a parameter or a local of
// the constructor instead of the variable around the class that has the same name.

const name = "outer";
const size = 1;

export function parameter() {
	const log: string[] = [];
	class Item {
		tag = name;
		read = () => name;
		short = { name };
		inner = (name: string) => name;
		constructor(name: string) {
			name += "!";
			log.push(name);
		}
	}
	const item = new Item("inner");
	return [...log, item.tag, item.read(), item.short.name, item.inner("own")];
}

export function parameterProperty() {
	const log: string[] = [];
	class Item {
		tag = `${name} ${size}`;
		constructor(
			readonly name: string,
			readonly size = name.size(),
		) {
			log.push(`${name} ${size}`);
		}
	}
	const item = new Item("four");
	return [...log, item.tag, item.name, item.size];
}

export function patterns() {
	class Item {
		all = [name, `${size}`];
		counts: number[];
		constructor({ name, list: [size] }: { name: string; list: number[] }, ...rest: number[]) {
			this.counts = [name.size(), size, rest.size()];
		}
	}
	const item = new Item({ name: "abc", list: [7] }, 1, 2);
	return [...item.all, ...item.counts];
}

export function beforeSuper() {
	const log: string[] = [];
	class Base {
		constructor(value: string) {
			log.push(value);
		}
	}
	class Item extends Base {
		tag = name;
		label = make();
		constructor() {
			const name = "local";
			super(name + make());
			log.push(name, this.tag, this.label, make());
			function make() {
				return " made";
			}
		}
	}
	new Item();
	return log;
}
function make() {
	return "outer made";
}

// the class's own name, and a name that no initializer uses
export function ownName() {
	class Item {
		static start = 5;
		value = Item.start;
		sum: number;
		constructor(Item: number, other: number) {
			this.sum = Item + other;
		}
	}
	const item = new Item(1, 2);
	return [item.value, item.sum];
}

// names that Luau can't have
const größe = 1;
const end = 2;
export function unusableNames() {
	class Item {
		size = größe + end;
		constructor(größe: number, public end = 7) {
			this.size += größe * 10 + end;
		}
	}
	const item = new Item(3);
	return [item.size, item.end];
}

// the constructor has temporaries of its own, which must not hide a renamed parameter
const result = 3;
export function besideTemporaries() {
	class Item {
		total = [1, 2].reduce((a, b) => a + b, result);
		message: unknown;
		constructor(
			result: number,
			run: () => void,
			error: string,
		) {
			try {
				run();
			} catch (error) {
				this.total += error as number;
			}
			this.message = `${error} ${result}`;
		}
	}
	const item = new Item(
		7,
		() => {
			throw 10;
		},
		"not enough",
	);
	return [item.total, item.message];
}
