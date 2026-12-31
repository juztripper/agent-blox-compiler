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
