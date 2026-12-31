// `finally` in a generator whose loop ends early, and in an async function that is cancelled. roblox-ts left both where
// they were, so what the `finally` was there for never happened.
const log = new Array<string>();

function* numbers(name: string) {
	try {
		yield 1;
		yield 2;
		yield 3;
	} finally {
		log.push(`close ${name}`);
	}
}

function note(text: string) {
	log.push(text);
	return text;
}

/** Runs `callback` and returns what was logged. */
function logged(callback: () => unknown) {
	log.clear();
	log.push(`${callback()}`);
	return [...log];
}

export function byBreak() {
	return logged(() => {
		for (const x of numbers("a")) {
			switch (x) {
				case 1:
					break;
				default:
					log.push("two");
			}
			if (x === 2) break;
		}
		log.push("after");
	});
}

export function byReturn() {
	const find = () => {
		for (const x of numbers("outer")) {
			for (const y of numbers("inner")) {
				if (y === 2) return `${x}${y}${note("value")}`;
			}
		}
	};
	return logged(find);
}

export function inTry() {
	const find = () => {
		for (const x of numbers("outer")) {
			try {
				for (const y of numbers("inner")) return x + y;
			} finally {
				log.push("finally");
			}
		}
	};
	const stop = () => {
		for (const x of numbers("loop")) {
			try {
				if (x === 2) break;
			} catch {}
		}
	};
	return [...logged(find), ...logged(stop)];
}

export function tuple() {
	const find = (): LuaTuple<[number, string]> => {
		for (const x of numbers("tuple")) return $tuple(x, "x");
		return $tuple(0, "");
	};
	const [x, text] = find();
	return [x, text];
}

export function toTheEnd() {
	return logged(() => {
		for (const x of numbers("end")) {
			const read = () => {
				return x;
			};
			if (read() === 1) continue;
		}
	});
}

// the generator is closed, so there is nothing more in it
export function reused() {
	const iterator = numbers("reused");
	for (const _ of iterator) break;
	return [...iterator].size();
}

export function delegated() {
	function* outer() {
		try {
			try {
				yield* (function* () {
					yield 0;
					throw "failed";
				})();
			} catch {
				log.push("caught");
			}
			yield* numbers("inner");
		} finally {
			log.push("close outer");
		}
	}
	return logged(() => {
		for (const x of outer()) if (x === 2) break;
	});
}

export function throwing() {
	function* failing() {
		try {
			yield 1;
		} finally {
			throw { code: 3 };
		}
	}
	try {
		for (const _ of failing()) break;
	} catch (e) {
		return (e as { code: number }).code;
	}
}

export function cancelled() {
	return logged(() => {
		const work = async () => {
			try {
				await Promise.delay(1);
			} catch {
				log.push("caught");
			} finally {
				log.push("finally");
			}
		};
		work().cancel();
	});
}
