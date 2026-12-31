// `for` loops that become `while` loops.

function limit(n: number) {
	return n;
}

// the counter of a loop with a closure over it was overwritten by a variable of the same name at a `continue`
export function shadowedAtContinue() {
	const log: string[] = [];
	const functions: Array<() => number> = [];
	for (let i = 0; i < limit(4); i++) {
		functions.push(() => i);
		if (i === 1) {
			const i = 99;
			log.push(`inner ${i}`);
			continue;
		}
		log.push(`${i}`);
	}
	for (let i = 0; i < limit(9); i++) {
		functions.push(() => i);
		i++;
		if (i === 3) {
			const i = 99;
			log.push(`inner ${i}`);
			continue;
		}
		log.push(`${i}`);
	}
	for (let i = 0; i < limit(3); i++) {
		const outer = i;
		{
			let i = 7;
			i += outer;
			log.push(`${i}`);
		}
	}
	for (let i = 0; i < limit(2); i++) {
		const i = 5;
		log.push(`body ${i}`);
	}
	return [log.join(" "), functions.map((f) => f()).join(" ")];
}

// the incrementor uses a name that the body declares
export function shadowedStep() {
	const log: number[] = [];
	const step = 2;
	for (let i = 0; i < limit(6); i += step) {
		if (i === 2) {
			const step = 100;
			log.push(step);
			continue;
		}
		log.push(i);
	}
	return log;
}

// a function in the initializer that calls itself, or one that is declared after it
export function recursiveInitializer() {
	const log: number[] = [];
	for (let i = 0, depth = (n: number): number => (n <= 0 ? 0 : depth(n - 1) + 1); i < limit(1); i++) {
		log.push(depth(3));
	}
	for (
		let i = 0, a = (n: number): number => (n <= 0 ? 0 : b(n - 1) + 1), b = (n: number): number => a(n);
		i < 2;
		i++, a = (n) => n * 10
	) {
		log.push(a(3), b(2));
	}
	return log;
}

export function closures() {
	const own: Array<() => number> = [];
	const bumps: Array<() => number> = [];
	for (let i = 0; i < limit(8); i++) {
		own.push(() => i);
		if (i === 2) {
			i = 5;
			continue;
		}
		bumps.push(() => ++i);
	}
	const instances: Array<{ value: number }> = [];
	for (let i = 0; i < limit(2); i++) {
		class Item {
			value = i;
		}
		instances.push(new Item());
	}
	return [
		bumps.map((f) => f()).join(" "),
		own.map((f) => f()).join(" "),
		instances.map((x) => x.value).join(" "),
	];
}

// closures in the condition and the incrementor see the variable of the iteration that they start
export function closuresInHead() {
	const functions: Array<() => number> = [];
	const keep = (f: () => number) => {
		functions.push(f);
		return true;
	};
	for (let i = 0; keep(() => i) && i < limit(2); i++) {}
	for (let i = 10; i < limit(12); i += keep(() => i) ? 1 : 0) {}
	for (let i = 20, first = () => i; i < limit(22); i++) {
		functions.push(first);
	}
	return functions.map((f) => f()).join(" ");
}

export function exits(list: readonly number[]) {
	const log: string[] = [];
	for (let i = 0; i < list.size(); i++) {
		switch (list[i]) {
			case 1:
				continue;
			case 2:
				log.push("two");
		}
		try {
			if (list[i] === 3) continue;
			if (list[i] === 9) break;
		} catch {}
		for (let j = 0; j < i; j++) {
			if (j === 1) continue;
			log.push(`${i} ${j}`);
		}
		if (list[i] === 7) {
			return log.join(", "); // done
		}
	}
	return `end ${log.join(", ")}`;
}

export function heads() {
	const log: number[] = [];
	const queue = [3, 2, 1, 0, 5];
	for (let i = 0, value: number | undefined; (value = queue[i]) !== undefined && value > 0; i++) {
		if (value === 2) continue;
		log.push(value);
	}
	for (let i = 0; i++ < limit(3); ) {
		if (i === 2) continue;
		log.push(i);
	}
	for (let i = 0, j = queue.size() - 1; i < j; i++, j--) {
		log.push(i * 10 + j);
	}
	for (let i = 0; ; i += 2) {
		if (i > 4) break;
		log.push(i);
	}
	let outer = 0;
	for (; outer < limit(3); outer++);
	log.push(outer);
	return log.join(" ");
}

// loops that count to a bound which stays the same are loops of Luau, which reads the bound once
export function counting(count: number, half: number) {
	const list = [5, 6, 7];
	const size = list.size();
	const log: Array<string> = [];
	for (let i = 0; i < size; i++) log.push(`up ${list[i]}`);
	for (let i = list.size() - 1; i >= 0; i--) log.push(`down ${list[i]}`);
	for (let i = 0; i < half; i++) log.push(`below ${i}`);
	for (let i = count; i > math.min(half, 1); i -= 1) log.push(`above ${i}`);
	for (let i = half; i <= count; i++) log.push(`from ${i}`);
	for (let y = 0; y < size - 1; y++) for (let x = y + 1; x < size; x++) log.push(`pair ${y} ${x}`);
	return log.join();
}

// and these are not: the bound changes, or the loop doesn't start at a whole number
export function notCounting(count: number, half: number) {
	const list = [5];
	const log: Array<string> = [];
	const less = () => (count -= 1);
	for (let i = 0; i < list.size(); i++) if (i < 2) list.push(i);
	for (let i = 0; i < count; i++) log.push(`${i} ${less()}`);
	for (let i = half; i < 3; i++) log.push(`half ${i}`);
	return [...log, list.join()].join();
}
