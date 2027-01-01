export interface Cell {
	readonly x: number;
	readonly y: number;
}

export interface Grid {
	readonly width: number;
	readonly height: number;
	readonly blocked: ReadonlySet<number>;
}

const DIRECTIONS: readonly Cell[] = [
	{ x: 1, y: 0 },
	{ x: -1, y: 0 },
	{ x: 0, y: 1 },
	{ x: 0, y: -1 },
];

interface Entry {
	readonly key: number;
	readonly priority: number;
}

function push(heap: Entry[], entry: Entry): void {
	let index = heap.size();
	heap.push(entry);
	while (index > 0) {
		const parent = (index - 1) >> 1;
		if (heap[parent].priority <= entry.priority) break;
		heap[index] = heap[parent];
		index = parent;
	}
	heap[index] = entry;
}

function pop(heap: Entry[]): Entry | undefined {
	const top = heap[0];
	const last = heap.pop();
	if (last === undefined || heap.size() === 0) return top;
	const size = heap.size();
	let index = 0;
	while (true) {
		let child = index * 2 + 1;
		if (child >= size) break;
		if (child + 1 < size && heap[child + 1].priority < heap[child].priority) child++;
		if (heap[child].priority >= last.priority) break;
		heap[index] = heap[child];
		index = child;
	}
	heap[index] = last;
	return top;
}

export function findPath(grid: Grid, start: Cell, goal: Cell): Cell[] | undefined {
	const { width, height, blocked } = grid;
	const toKey = (x: number, y: number) => y * width + x;
	const goalKey = toKey(goal.x, goal.y);
	const startKey = toKey(start.x, start.y);
	const cameFrom = new Map<number, number>();
	const costs = new Map<number, number>([[startKey, 0]]);
	const open: Entry[] = [{ key: startKey, priority: 0 }];

	while (open.size() > 0) {
		const { key } = pop(open)!;
		if (key === goalKey) {
			const path: Cell[] = [];
			let current: number | undefined = key;
			while (current !== undefined) {
				path.unshift({ x: current % width, y: math.floor(current / width) });
				current = cameFrom.get(current);
			}
			return path;
		}
		const x = key % width;
		const y = math.floor(key / width);
		const cost = costs.get(key)! + 1;
		for (const direction of DIRECTIONS) {
			const nextX = x + direction.x;
			const nextY = y + direction.y;
			if (nextX < 0 || nextY < 0 || nextX >= width || nextY >= height) continue;
			const nextKey = toKey(nextX, nextY);
			if (blocked.has(nextKey) || cost >= (costs.get(nextKey) ?? math.huge)) continue;
			costs.set(nextKey, cost);
			cameFrom.set(nextKey, key);
			push(open, { key: nextKey, priority: cost + math.abs(goal.x - nextX) + math.abs(goal.y - nextY) });
		}
	}
	return undefined;
}
