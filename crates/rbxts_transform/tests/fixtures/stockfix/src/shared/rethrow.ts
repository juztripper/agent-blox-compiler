// What `catch` gets. Luau's `error` writes the position before a string or a number. roblox-ts let it do so each time a
// value was thrown again, by `throw e` or by the runtime library, so the value that arrived was another one.
export function numbers() {
	const caught = new Array<defined>();
	const count: number | string = 4;
	for (const value of [1, 2.5]) {
		try {
			throw value;
		} catch (e) {
			caught.push(e as defined);
		}
	}
	try {
		throw count;
	} catch (e) {
		caught.push(e as defined);
	}
	return caught;
}

export function again() {
	let first: unknown;
	try {
		try {
			try {
				error("boom");
			} catch (e) {
				first = e;
				throw e;
			}
		} finally {
			first = first;
		}
	} catch (e) {
		return e === first;
	}
}

// one that is known to be a text here is still the caught value
export function narrowed() {
	try {
		try {
			raiseText("text");
		} catch (e) {
			if (typeIs(e, "string")) throw e;
		}
	} catch (e) {
		return e;
	}
}

const raiseText = (value: unknown) => {
	throw value;
};

export function unknownValue() {
	const raise = (value: unknown) => {
		throw value;
	};
	try {
		raise("text");
	} catch (e) {
		return e;
	}
}

export async function awaited() {
	const caught = new Array<defined>();
	for (const reason of ["not found", 5]) {
		try {
			await Promise.reject(reason);
		} catch (e) {
			caught.push(e as defined);
		}
		try {
			await (async () => {
				await Promise.reject(reason);
			})();
		} catch (e) {
			caught.push(e as defined);
		}
		try {
			Promise.reject(reason).expect();
		} catch (e) {
			caught.push(e as defined);
		}
	}
	return caught;
}

export function generator() {
	function* failing(value: unknown) {
		yield 1;
		throw value;
	}
	const iterator = failing("text");
	iterator.next();
	try {
		iterator.next();
	} catch (e) {
		return e;
	}
}
