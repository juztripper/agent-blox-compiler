// Callbacks written in the call of an array method (`macros/callbacks.rs`): a small one is the body of the loop, a longer
// one is stored, and either only gets the arguments that it takes.
interface Item {
	left: number;
	name?: string;
}
declare const list: Array<Item>;
declare function use(...values: Array<unknown>): void;
declare function isFine(item: Item): boolean | undefined;
declare function named(item: Item): string | undefined;

export const lefts = list.map((item) => item.left);
export const indexes = list.map((item, index) => item.left + index);
export const ones = list.map(() => 1);
export const names = list.mapFiltered((item) => item.name);
export const called = list.mapFiltered(named);
export const some = list.some(({ left }) => left > 1);
export const every = list.every((item) => item.left > 1 && item.name !== undefined);
export const found = list.find((item) => item.name === "a");
export const at = list.findIndex((item, i) => item.left === i);
// may be nil: compared with true
export const maybe = list.filter((item) => isFine(item));

list.forEach((item) => use(item));
list.forEach((item) => (item.left += 1));
list.forEach((item) => item.left);
list.forEach((item, i) => {
	const double = item.left * 2;
	if (double > 1) use(double, i);
});

// each item has its own locals
export const later = list.map((item) => () => item.left);

// a callback that leaves early, and some that have to stay functions: they write to a parameter, or take the list
list.forEach((item) => {
	if (item.left > 1) return;
	use(item);
});
export const written = list.map((item) => {
	item = { left: 1 };
	return item;
});
export const whole = list.filter((item, i, all) => all.size() > i);
export const defaults = list.map((item, i = 1) => i);

// a longer one, which gains nothing
list.forEach((item) => {
	use(item.left + 1, item.left + 2, item.left + 3, item.left + 4);
	use(item.left + 5, item.left + 6, item.left + 7, item.left + 8);
	use(item.left + 9, item.left + 10, item.left + 11, item.left + 12);
});

// the parameter has the name of the list
export function shadow(items: Array<Item>) {
	return items.filter((items) => items.left > 1).map((items) => items.left);
}

// the list is read once, before the callback can change it
export function once(bag: { items: Array<Item> }) {
	return bag.items.filter((item) => {
		bag.items = [];
		return item.left > 1;
	});
}
