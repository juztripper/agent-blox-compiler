// A rest parameter that is only passed on needs no table: `f(...)`. Functions that the compiler makes can't read `...`.
const count = (...values: unknown[]) => values.size();
declare function argumentCount(...values: unknown[]): number;

class Base {
	size: number;
	constructor(...values: number[]) {
		this.size = count(...values);
	}
	add(...values: number[]) {
		return this.size + count(...values);
	}
}
class Derived extends Base {
	constructor(first: string, ...values: number[]) {
		super(...values);
	}
	add(...values: number[]) {
		return super.add(...values) + 100;
	}
}

export function passedOn() {
	const make = (...values: number[]) => new Derived("a", ...values);
	const wrap =
		<T extends unknown[], R>(callback: (...values: T) => R) =>
		(...values: T) =>
			callback(...values);
	const maybe = (...values: number[]) => (count as typeof count | undefined)?.(...values);
	return [make(1, 2).size, make(1).add(1, 2, 3), wrap((a: number, b: number) => a - b)(5, 2), maybe(1, 2)];
}

// `undefined` at the end is an argument too
export function trailing() {
	const amount = (...values: unknown[]) => argumentCount(...values);
	return [amount(1, undefined), amount(undefined), amount()];
}

export function kept() {
	const written = (...values: number[]) => {
		values.push(1);
		return count(...values);
	};
	const captured =
		(...values: number[]) =>
		() =>
			count(...values);
	const inTry = (...values: number[]) => {
		try {
			return count(...values);
		} catch {
			return -1;
		}
	};
	const inField = (...values: number[]) => {
		class Holder {
			size = count(...values);
		}
		return new Holder().size;
	};
	const both = (...values: number[]) => count(...values) + values.size();
	return [written(1), captured(1, 2)(), inTry(1), inField(1, 2, 3), both(1)];
}

// a callback in its loop passes them on, but a function that comes later can't
export class Signals {
	private listeners = new Map<string, Array<(...values: unknown[]) => void>>();

	public on(name: string, listener: (...values: unknown[]) => void) {
		this.listeners.set(name, [...(this.listeners.get(name) ?? []), listener]);
	}
	public emit(name: string, ...values: unknown[]) {
		this.listeners.get(name)?.forEach((listener) => listener(...values));
	}
	public later(name: string, ...values: unknown[]) {
		return this.listeners.get(name)?.map((listener) => () => listener(...values));
	}
	public sized(name: string, ...values: unknown[]) {
		this.listeners.get(name)?.forEach((listener) => listener(values.size(), ...values));
	}
	public hidden(...values: number[]) {
		return [5].map((x) => {
			const values = [x, x];
			return count(...values);
		})[0] + [1].map(() => count(...values))[0];
	}
}
export function throughCallbacks() {
	const signals = new Signals();
	const seen: number[] = [];
	signals.on("a", (...values) => seen.push(argumentCount(...values)));
	signals.emit("a", 1, undefined);
	signals.later("a", 1, 2, 3)?.forEach((run) => run());
	signals.sized("a", 1);
	return [...seen, signals.hidden(1, 2, 3)];
}
