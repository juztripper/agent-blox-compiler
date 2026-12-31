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
	const more = () => list.push(7);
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
		// not seen: nothing here says that `more` changes the list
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
