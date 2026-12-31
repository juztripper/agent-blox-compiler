// functions: parameters, defaults, destructuring, rest, methods, nested functions, generators
export function helper(a: number, b = 2, ...rest: Array<number>) {
	probeLive();
	const c = a + b;
	const inner = (x: number, { y, z }: { y: number; z: number }) => {
		probeLive();
		return x + y + z + c;
	};
	probeLive();
	return inner(c, { y: rest.size(), z: 1 });
}

export const object = {
	method(this: object, p: number) {
		probeLive();
		return p;
	},
	arrow: ([first, second]: [number, number]) => {
		probeLive();
		return first + second;
	},
};

export function* generator(n: number) {
	probeLive();
	yield n;
}

export async function asynchronous(n: number) {
	const doubled = n * 2;
	probeLive();
	return doubled;
}

export function hoisting() {
	if (flag) {
		probeLive();
		later();
	}
	const value = 1;
	while (value > 0) {
		probeLive();
		laterToo(value);
	}
	function later() {}
	function laterToo(v: number) {
		probeLive();
		return v;
	}
}

export function arrowBody() {
	const f = () => probeLive();
	return f;
}

// functions that are lowered before the statements that need them, with the variables that they use
export function movedFunctions(kind: number) {
	const before = kind + 1;
	probeLive();
	early(before);
	const between = 2;
	probeLive();
	switch (kind) {
		case 1: {
			probeLive();
			break;
		}
		case 2:
			shared();
			break;
		case 3:
			const own = 3;
			probeLive();
			function shared() {
				probeLive();
				return own;
			}
	}
	return early(between);
	function early(n: number) {
		const local1 = n;
		probeLive();
		return nested(local1);
	}
	function nested(n: number) {
		probeLive();
		return n + between;
	}
}
