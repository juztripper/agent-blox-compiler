// The list methods visit the values that the list has when they start. roblox-ts visited the ones that the callback adds,
// too, which could go on forever.
export function forEach() {
	const list = [1, 2, 3];
	let calls = 0;
	list.forEach((x) => {
		if (calls++ < 10) list.push(x);
	});
	return [list.size(), calls];
}

export function values() {
	const list = [1, 2];
	const other = [1];
	const more = () => other.push(7);
	return [
		list.map((x) => {
			list.push(x);
			return x * 2;
		}),
		list.filter((x) => {
			list.push(3);
			return x === 3;
		}),
		list.mapFiltered((x) => {
			const add = () => list.unshift(0);
			add();
			return x > 1 ? x : undefined;
		}),
		// `more` adds to another list
		list.size() + [1].map(() => more()).size(),
	];
}

export function searches() {
	const list = [1, 2];
	const add = (value: number) => (list[list.size()] = value);
	const found = list.find((x) => {
		list.push(5);
		return x === 5;
	});
	const index = [1, 2].findIndex((x) => x === add(x) + 1);
	const some = list.some((x) => {
		list[list.size()] = 6;
		return x === 6;
	});
	const every = list.every((x) => {
		list.insert(list.size(), 7);
		return x !== 7;
	});
	return [found === undefined, index, some, every];
}

export class Queue {
	private jobs = [1, 2, 3];

	public run() {
		const seen: number[] = [];
		this.jobs.forEach((job) => {
			seen.push(job);
			this.jobs.remove(0);
			this.jobs.push(job * 10);
		});
		return [seen, this.jobs];
	}
}

export const runQueue = () => new Queue().run();

// the callback calls what adds to the list: a method, a function, or one that the list holds
export class Pool {
	public items = [1, 2, 3];
	private left = 9;

	public add(item: number) {
		if (this.left-- > 0) this.items.push(item * 10);
	}
	public throughMethod() {
		this.items.forEach((item) => this.add(item));
		const { items } = this;
		items.forEach((item) => this.add(item));
		return items;
	}
}
export const throughMethod = () => new Pool().throughMethod();

export function throughFunction() {
	const list = [1, 2];
	let left = 9;
	const add = (x: number) => {
		if (left-- > 0) list.push(x);
	};
	list.forEach((x) => add(x));
	list.forEach(add);
	return list;
}

export function throughCallbacks() {
	const listeners = new Array<{ run: () => void }>();
	const plain = new Array<() => void>();
	let left = 9;
	const again = () => {
		if (left-- > 0) plain.push(again);
	};
	const listen = () => {
		if (left-- > 0) listeners.push({ run: listen });
	};
	plain.push(again);
	plain.forEach((run) => run());
	listeners.push({ run: listen });
	listeners.forEach((listener) => listener.run());
	listeners.forEach(({ run }) => run());
	return [plain.size(), listeners.size()];
}

export function byIndex() {
	const list = [1, 2];
	list.forEach((x, i) => {
		if (i < 9) list[i + 1] = x + 1;
	});
	const same = [1, 2];
	same.forEach((x, i) => (same[i] = x * 2));
	return [...list, ...same];
}

// the loop goes on over the list it began with
export function replaced() {
	let list = [1, 2];
	const seen: number[] = [];
	list.forEach((x) => {
		seen.push(x);
		list.push(x);
		list = [7, 8, 9];
	});
	return seen;
}

// what the callback calls isn't known here: a method of another file, or a function that somebody gave
export class Shelf {
	public constructor(
		private pool: Pool,
		private sold: (item: number) => void,
	) {}

	public sell() {
		this.pool.items.forEach((item) => this.sold(item));
		return this.pool.items.filter((item) => {
			this.sold(item);
			return item > 0;
		});
	}
}
export const throughOthers = () => {
	const pool = new Pool();
	return new Shelf(pool, (item) => pool.add(item)).sell();
};

// a list that nothing else has, and one that has a place for each id
export function ownLists(list: number[], call: (x: number) => number) {
	const doubles = list.map((x) => x * 2);
	const results: number[] = [];
	doubles.forEach((x) => results.push(call(x)));
	const byId: number[] = [];
	byId[70] = 1;
	byId[9000] = 2;
	let sum = 0;
	byId.forEach((x, id) => (sum += call(x) * id));
	list.forEach((x) => call(x));
	return [...results, sum];
}
export const runOwnLists = () => ownLists([1, 2], (x) => x + 1);
