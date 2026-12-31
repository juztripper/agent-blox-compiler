// `try` without a `finally` is a `pcall`, and its `catch` an `if` after it. What can go wrong: which way out of the block
// was meant, whether `undefined` was returned or nothing, and names, because the `pcall` declares the variable of the
// `catch` around the statement.
declare function never(): never;

export function returns(x: number): number {
	try {
		if (x === 0) throw 1;
		return x;
	} catch (e) {
		return -(e as number);
	}
}

export function catchGoesOn(x: number) {
	const log = new Array<string>();
	const run = () => {
		try {
			if (x === 0) throw 1;
			return x;
		} catch (e) {
			log.push(`caught ${e}`);
		}
		return "end";
	};
	log.push(`${run()}`);
	return log;
}

// every way out of the block and of the `catch`, from inside a loop
export function exits(x: number) {
	const log = new Array<string>();
	const run = () => {
		for (const i of [1, 2, 3, 4, 5, 6, 7]) {
			try {
				if (i === x) return `return ${i}`;
				if (i === 1) continue;
				if (i === 6 && x > 10) break;
				if (i >= 3) throw i;
			} catch (e) {
				if (e === x - 10) return `caught ${i}`;
				if (e === 3) continue;
				if (e === 7) break;
			}
			log.push(`${i}`);
		}
		return "end";
	};
	log.push(run());
	return log;
}

export function undefinedOrNothing(x: boolean) {
	try {
		if (x) return undefined;
	} catch {}
	return "went on";
}

export function inSwitch(x: number) {
	const log = new Array<string>();
	for (const i of [1, 2]) {
		switch (x) {
			case 1:
				try {
					break;
				} catch {}
			case 2:
				try {
					never();
				} catch {
					break;
				}
			case 3:
				try {
					continue;
				} catch {}
			case 4:
				try {
					throw 1;
				} catch {
					continue;
				}
			default:
				log.push("default");
		}
		log.push(`after ${i}`);
	}
	return log;
}

// inside `finally` statements, whose blocks are functions, and around them
export function mixed(x: number) {
	const log = new Array<string>();
	const run = () => {
		for (const i of [1, 2]) {
			try {
				try {
					try {
						if (x === 1) return "block";
						if (x === 2) continue;
						if (x === 3) break;
						throw 5;
					} finally {
						log.push("inner");
					}
				} catch (e) {
					if (x === 4) return `catch ${e}`;
					if (x === 5) continue;
					if (x === 6) break;
					throw `${i}`;
				}
			} finally {
				log.push("outer");
			}
		}
		return "end";
	};
	try {
		log.push(run());
	} catch (e) {
		log.push((e as string).sub(-1)[0]);
	}
	return log;
}

const e = "outer";
export function names() {
	const log = new Array<string>();
	try {
		log.push(e);
		throw 1;
	} catch (e) {
		const read = () => `${e}`;
		log.push(read());
	}
	log.push(e);
	try {
		throw 2;
	} catch (later) {
		log.push(`${later}`);
	}
	let later = 7;
	later++;
	log.push(`${later}`);
	return log;
}

class Named {
	value = 1;
	read() {
		try {
			throw 1;
		} catch (self) {
			return [this.value, self as number, this.value];
		}
	}
}

export function reserved() {
	return new Named().read();
}

// each closure has the variable of its own iteration, also after the variable was written
export function closures() {
	const reads = new Array<() => unknown>();
	for (const i of [1, 2]) {
		try {
			throw i * 10;
		} catch (caught) {
			reads.push(() => caught);
			caught = (caught as number) + 1;
		}
	}
	try {
		throw 3;
	} catch (caught) {
		reads.push(() => caught);
	}
	return reads.map((read) => read() as defined);
}

export function patterns() {
	try {
		throw { a: 1, b: [2, 3] };
	} catch (e) {
		const {
			a,
			b: [first],
		} = e as { a: number; b: number[] };
		return { a, first };
	}
}

export function tuple(x: number) {
	const pair = (): LuaTuple<[number, string | undefined, number?]> => {
		try {
			try {
				if (x === 0) throw 1;
				return $tuple(x, undefined, 3);
			} finally {
				x += 1;
			}
		} catch {
			return $tuple(-1, "caught");
		}
	};
	const [first, second, third] = pair();
	return [first, second === undefined, third === undefined, select("#", ...pair())];
}

export async function inAsync(x: number) {
	try {
		await Promise.delay(0);
		if (x === 1) throw 9;
		return await Promise.resolve(x);
	} catch (e) {
		await Promise.delay(0);
		return e;
	}
}

export function inGenerator() {
	function* numbers() {
		try {
			yield 1;
			task.wait();
			throw 2;
		} catch (e) {
			yield e as number;
		}
	}
	return [...numbers()];
}
