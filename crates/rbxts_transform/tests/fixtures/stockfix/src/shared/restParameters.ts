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
