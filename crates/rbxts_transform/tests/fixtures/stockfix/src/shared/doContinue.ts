// `continue` in a do/while jumped over the statements that the condition needs: the first loop never ended, and a
// script with the second one didn't load.

export function counter() {
	const log: number[] = [];
	let i = 0;
	let rounds = 0;
	do {
		if (++rounds > 20) break;
		if (i === 2) continue;
		log.push(i);
	} while (++i < 5);
	return [log, i];
}

export function temporaries() {
	const log: number[] = [];
	let i = 0;
	do {
		const i2 = i;
		if (i2 === 1) continue;
		log.push(i2);
	} while (i++ < 3 && i !== 100);
	return [log, i];
}

export function negated() {
	const queue = [1, 2, 3, 4];
	const log: number[] = [];
	let value: number | undefined;
	do {
		value = queue.shift();
		if (value === 2) continue;
		log.push(value ?? 0);
	} while (!(queue.shift() === undefined || queue.isEmpty()));
	return log;
}

// through a switch and a try statement, with a loop inside that has its own `continue`
export function nested() {
	const log: string[] = [];
	let i = 0;
	do {
		switch (i) {
			case 1:
				continue;
			case 2:
				log.push("two");
		}
		try {
			if (i === 3) continue;
			log.push(`try ${i}`);
		} finally {
			log.push(`finally ${i}`);
		}
		for (const j of [0, 1]) {
			if (j === 0) continue;
			log.push(`${i} ${j}`);
		}
	} while (++i < 5);
	return log;
}

export function closures() {
	const functions: Array<() => number> = [];
	let i = 0;
	do {
		const own = i * 10;
		functions.push(() => own);
		if (i === 1) continue;
		functions.push(() => own + 1);
	} while ((i += 1) < 3);
	return functions.map((f) => f());
}

// only the inner loop is continued: the outer keeps its form
export function innerOnly() {
	const log: number[] = [];
	let i = 0;
	do {
		for (const j of [0, 1]) {
			if (j === 0) continue;
			log.push(i + j);
		}
	} while (++i < 3);
	return log;
}
