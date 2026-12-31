// Defaults, destructuring and rest parameters of a generator. roblox-ts evaluated them at the first `next()` instead of
// at the call, and wrote `{ ... }` into the inner function, where `...` doesn't exist: the module didn't load.
function* list(first: number, ...rest: number[]) {
	yield first;
	for (const x of rest) yield x;
	rest = [rest.size()];
	yield rest[0];
}

export function rest() {
	return [...list(1, 2, 3)];
}

export function defaults() {
	let calls = 0;
	const count = () => (calls += 1);
	function* numbers(a = count(), b = a + 1) {
		yield a;
		yield b;
	}
	const iterator = numbers();
	calls = 10;
	return [iterator.next().value, iterator.next().value, calls];
}

export function destructured() {
	function* read({ a, b: [c] }: { a: number; b: number[] }) {
		yield a;
		yield c;
	}
	const source = { a: 1, b: [2] };
	const iterator = read(source);
	source.a = 10;
	source.b[0] = 20;
	return [iterator.next().value, iterator.next().value];
}

class Counter {
	step = 2;
	*count(from = this.step, ...more: number[]) {
		yield from;
		yield this.step;
		yield more.size();
	}
}

export function method() {
	const counter = new Counter();
	const iterator = counter.count(undefined, 7, 8);
	counter.step = 5;
	return [iterator.next().value, iterator.next().value, iterator.next().value];
}

// the default throws at the call, before there is an iterator
export function throwsAtCall() {
	const fail = (): number => {
		throw "x";
	};
	function* never(a = fail()) {
		yield a;
	}
	let made = false;
	try {
		never();
		made = true;
	} catch {}
	return made;
}

// the parameter and the closure in its default are one variable
export function closure() {
	function* numbers(a: number, read = () => a) {
		a += 1;
		yield read();
	}
	return [...numbers(1)];
}

export function nested() {
	function* outer(...a: number[]) {
		const inner = function* (...b: number[]) {
			yield a.size();
			yield b.size();
		};
		yield* inner(1, 2);
	}
	return [...outer(1, 2, 3)];
}
