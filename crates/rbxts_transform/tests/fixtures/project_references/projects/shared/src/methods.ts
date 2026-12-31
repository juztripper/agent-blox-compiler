// A `function` in an object takes a `self`: its declaration has to say so to the projects that import it.
export const adder = {
	base: 1,
	add: function (n: number) {
		return this.base + n;
	},
	arrow: (n: number) => n + 1,
	method(n: number) {
		return n + 2;
	},
	free: function (this: void, n: number) {
		return n + 3;
	},
	nested: {
		first: function <T extends defined>(value: T, ...rest: Array<T>): T {
			return rest[0] ?? value;
		},
	},
};

export function makeAdder(base: number) {
	return {
		base,
		/** Adds a number. */
		add: function (n: number) {
			return this.base + n;
		},
	};
}

export class Holder {
	public adder = { base: 2, add: function (n: number) { return this.base + n; } };
	public plain = function (n: number) {
		return n;
	};
}

// the ways that the type of such an object is written into a declaration
const add = { add: function (n: number) { return n + 1; } };
export const list = [add];
export const constant = { frozen: function (n: number) { return n; } } as const;
export const readonlyList = [{ add: function (n: number) { return n; } }] as const;
export const byName = new Map([["add", { add: function (n: number) { return n; } }]]);
export const maybe = math.random() > 2 ? undefined : { add: function (n: number) { return n; } };
export const makers = { make: () => ({ add: function (n: number) { return n; } }), several: () => $tuple(1, add) };
export async function later() {
	return { add: function (n: number) { return n; } };
}
export namespace Tools {
	export const inner = { add: function (n: number) { return { base: n, more: function (m: number) { return m; } }; } };
}
export default { add: function (n: number) { return n; } };
