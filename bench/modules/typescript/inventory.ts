export interface Item {
	readonly id: string;
	readonly maxStack: number;
	readonly weight: number;
}

export interface Stack {
	readonly id: string;
	count: number;
}

export interface Inventory {
	readonly capacity: number;
	stacks: Stack[];
}

export function createInventory(capacity: number): Inventory {
	return { capacity, stacks: [] };
}

/** Adds items to open stacks first, then to new ones. Returns how many did not fit. */
export function addItem(inventory: Inventory, { id, maxStack }: Item, count: number): number {
	let left = count;
	for (const stack of inventory.stacks) {
		if (left <= 0) break;
		if (stack.id !== id || stack.count >= maxStack) continue;
		const moved = math.min(left, maxStack - stack.count);
		stack.count += moved;
		left -= moved;
	}
	while (left > 0 && inventory.stacks.size() < inventory.capacity) {
		const moved = math.min(left, maxStack);
		inventory.stacks.push({ id, count: moved });
		left -= moved;
	}
	return left;
}

export function countItem(inventory: Inventory, id: string): number {
	return inventory.stacks.filter((stack) => stack.id === id).reduce((sum, stack) => sum + stack.count, 0);
}

export function removeItem(inventory: Inventory, id: string, count: number): boolean {
	if (countItem(inventory, id) < count) return false;
	let left = count;
	for (const stack of inventory.stacks) {
		if (stack.id !== id) continue;
		const taken = math.min(left, stack.count);
		stack.count -= taken;
		left -= taken;
	}
	inventory.stacks = inventory.stacks.filter((stack) => stack.count > 0);
	return true;
}

export function totalWeight(inventory: Inventory, items: ReadonlyMap<string, Item>): number {
	return inventory.stacks.reduce((sum, { id, count }) => sum + (items.get(id)?.weight ?? 0) * count, 0);
}
