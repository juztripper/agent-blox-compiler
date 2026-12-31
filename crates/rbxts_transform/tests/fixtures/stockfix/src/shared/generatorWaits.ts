// A generator whose body waits for the engine (`task.wait`, `InvokeServer`, another promise). roblox-ts took each wait
// for a `yield`: the loop got `undefined`, and the value came when nobody asked for it.
function* slow(): Generator<number, string, number | undefined> {
	task.wait();
	yield 1;
	task.wait();
	const received = yield 2;
	task.wait();
	return `end ${received}`;
}

export function loop() {
	const values = new Array<number>();
	for (const x of slow()) values.push(x);
	return values;
}

export function spread() {
	return [...slow(), ...slow()];
}

export function byHand() {
	const iterator = slow();
	const first = iterator.next();
	const second = iterator.next();
	const third = iterator.next(5);
	const fourth = iterator.next();
	return [first.value, first.done, second.value, third.value, third.done, fourth.value === undefined, fourth.done];
}

export function delegated() {
	function* outer() {
		yield* slow();
		task.wait();
		for (const x of slow()) yield x * 10;
	}
	return [...outer()];
}

export async function inAsync() {
	const values = new Array<number>();
	for (const x of slow()) {
		values.push(x);
		await Promise.delay(0);
	}
	return values;
}

export function throwsAfterWait() {
	function* failing() {
		yield 1;
		task.wait();
		throw { code: 5 };
	}
	const iterator = failing();
	iterator.next();
	let code = 0;
	try {
		iterator.next();
	} catch (e) {
		code = (e as { code: number }).code;
	}
	return [code, iterator.next().done];
}

// a second `next()` can't be answered while the first one waits, or while the body runs
export function reentrant() {
	const log = new Array<string>();
	const iterator = slow();
	task.spawn(() => log.push(`first ${iterator.next().value}`));
	try {
		iterator.next();
	} catch {
		log.push("refused");
	}
	while (log.size() < 2) task.wait();
	log.push(`second ${iterator.next().value}`);

	const recursive: { read?: Generator<number> } = {};
	recursive.read = (function* () {
		try {
			recursive.read!.next();
		} catch {
			log.push("refused");
		}
		yield 1;
	})();
	recursive.read.next();
	return log;
}

// the promise that waited in `next()` is cancelled: the next one to ask gets the value
export function cancelledConsumer() {
	const iterator = slow();
	const cancelled = Promise.try(() => iterator.next());
	cancelled.cancel();
	return [iterator.next().value, iterator.next().value];
}
