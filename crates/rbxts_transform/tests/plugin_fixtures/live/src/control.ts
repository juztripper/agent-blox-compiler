// switch (fallthrough flag, a default in the middle, shared case variables, `continue` through it) and try
export function control(n: number, list: Array<number>) {
	switch (n) {
		case 1:
		case 2: {
			probeLive();
			break;
		}
		case 3:
			probeLive();
		// falls through
		case 4:
			probeLive();
			break;
	}
	switch (n + 1) {
		case 1:
			probeLive();
			break;
		default:
			probeLive();
			break;
		case 2:
			probeLive();
	}
	switch (n) {
		case 1:
			let shared = 1;
			probeLive();
			break;
		case 2:
			shared = 2;
			probeLive();
			use(shared);
			break;
	}
	// a default in the middle shares its variables with the cases after it (`local other` before its `if`)
	switch (n) {
		case 1:
			probeLive();
			break;
		default:
			let other = n;
			const own = 2;
			probeLive();
			use(other, own);
		// falls through
		case 3:
			other = 3;
			probeLive();
			use(other);
	}
	for (const value of list) {
		switch (value) {
			case 0:
				probeLive();
				continue;
		}
		probeLive();
	}
	try {
		const attempt = n;
		probeLive();
		use(attempt);
	} catch (error) {
		probeLive();
		use(error);
	} finally {
		probeLive();
	}
}

// a try statement without `finally`: the catch block is no function, and sees the variables of the `pcall`
export function catches(n: number, value: number) {
	const first = n;
	try {
		const attempt = n;
		probeLive();
		if (attempt === 1) return attempt;
	} catch (value) {
		const inside = value;
		probeLive();
		use(inside);
	}
	try {
		probeLive();
	} catch (caught) {
		probeLive();
		use(caught);
	}
	try {
		probeLive();
		return n;
	} catch {
		probeLive();
	}
	probeLive();
	use(first, value);
}

export function* leftEarly(source: () => Generator<number>, ...rest: number[]) {
	for (const value of source()) {
		probeLive();
		if (value === 1) break;
		yield value + rest.size();
	}
	probeLive();
}

// plugin insertions and prerequisites before a mark
export function insertions() {
	use(probeInsert(2), probeLive());
	const value = probePrereq();
	probeLive();
	use(value, probeHoist(), probeLive());
	return value;
}

export namespace Space {
	export const member = 1;
	probeLive();
	export namespace Inner {
		probeLive();
	}
}

// a do/while whose `continue` moves the test of its condition to the start of the next round
export function doWithContinue(values: number[]) {
	let i = 0;
	const before = values.size();
	do {
		const own = i;
		probeLive();
		if (own === 1) {
			probeLive();
			continue;
		}
		probeLive();
	} while (++i < before);
	probeLive();
}

// loops whose variables are copied for each iteration, and one that keeps the flag
export function forLoops(values: number[]) {
	const functions: Array<() => number> = [];
	for (let i = 0; i < values.size(); i++) {
		probeLive();
		if (i === 1) continue;
		const own = i;
		functions.push(() => i + own);
		probeLive();
	}
	for (let i = 0; i < values.size(); i++) {
		i += 1;
		const i2 = i;
		functions.push(() => i);
		probeLive();
		{
			const i = i2;
			probeLive();
			if (i === 3) continue;
		}
	}
	for (let i = 0, first = () => i; i < values.size(); i += values.size() - first()) {
		probeLive();
		const values = [i];
		probeLive();
		print(values);
	}
	probeLive();
}

// a switch written as an `if … elseif … else`: its clauses share a variable and a function
export function switchChain(kind: number, values: number[]) {
	for (const value of values) {
		switch (value) {
			case 1:
				probeLive();
				const first = 1;
				probeLive();
				break;
			case values.size():
				probeLive();
				continue;
			case kind++:
			default:
				const last = 2;
				probeLive();
				print(last, shared());
				break;
			case 4:
				const own = 4;
				probeLive();
				function shared() {
					probeLive();
					return own;
				}
				break;
		}
		probeLive();
	}
	switch (kind) {
		case kind + values.size():
			probeLive();
			return 1;
		case kind++:
			const local1 = kind;
			probeLive();
			return local1;
		default:
			probeLive();
	}
	probeLive();
	return 0;
}
