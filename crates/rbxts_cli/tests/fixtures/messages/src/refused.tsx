// roblox-ts's own errors, one or more of each
declare const value: unknown;
declare const names: Array<string>;
declare const map: Map<string, number>;
declare const position: Vector3;
declare const iterable: Iterable<number>;
declare function pair(): LuaTuple<[number, number]>;

print(typeof value === "string", "object" === typeof value, typeof value === "undefined", typeof value);
print(null, /a/, 1n, +"1", -position, globalThis, position < position, { ...position });
print(value == undefined, value != undefined, map.size, names.push, value instanceof Vector3);
print($range(1, 2), $tuple(1), import(names[0]), Map);
print("%s".format(...names));
var old = 1;
for (const key in {}) print(key, old);
for (const item of iterable) print(item);
outer: for (const name of names) {
	print(name);
	continue outer;
}
debugger;
enum Kind {
	A,
}
enum Kind {
	B = 2,
}
namespace Space {
	export const a = 1;
}
namespace Space {
	export const b = 1;
}
const named = function inner() {
	return arguments;
};
print(named, math.max(...names.map((name) => name.size()), 1), Kind.A, Space.a);
class Base {
	#secret = 1;
	__index = 1;
	accessor size = 1;
	get value() {
		return this.#secret;
	}
	static make() {}
	make() {}
	__add() {}
}
print(new Base(), Base.prototype);
class Extended extends Map<string, number> {}
print(Extended);
async function* stream() {
	yield 1;
}
async function wait() {
	for await (const item of [Promise.resolve(1)]) print(item);
}
let first: number, second: number;
print(stream, wait, ([first, second] = pair()));
interface Store {
	callback: () => void;
	method(): void;
}
const store: Store = { callback() {}, method: () => {} };
print(store, map.get?.("a"));
declare namespace React {
	const Fragment: unknown;
	function createElement(...args: Array<unknown>): unknown;
	namespace JSX {
		interface IntrinsicElements {
			frame: { children?: unknown };
		}
	}
}
print(<frame>{...names}a</frame>, <frame>&#x110000;</frame>);
declare const either: Array<number> | { [index: number]: number };
declare function keep<T>(value: T): T;
print(either[0], keep<LuaTuple<[number, number]>>(pair()));
