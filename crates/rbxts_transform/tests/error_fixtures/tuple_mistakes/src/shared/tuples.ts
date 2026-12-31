// Functions written here that return a `LuaTuple` in one place and a single value in another.
type Flatten<T extends unknown[]> = T extends [infer U] ? U : LuaTuple<T>;

declare function each<V, K>(callback: (value: number) => LuaTuple<[V, K]> | V): void;
declare function either(): LuaTuple<[number, number]> | number;

// this function returns a table, whatever its type says
function get<T extends unknown[]>(...items: T): Flatten<T> {
	return items as unknown as Flatten<T>;
}
export const [a, b] = get(1, 2);

// and this one takes one value from its callback
function first<V, K>(callback: (value: number) => LuaTuple<[V, K]> | V) {
	return callback(1);
}
first((value) => $tuple(value, value));

each((value) => {
	if (value > 1) return either();
	return value;
});

export const stored = $tuple(1, 2);

export function choose(condition: boolean) {
	return condition ? $tuple(1, 2) : $tuple(3, 4);
}
