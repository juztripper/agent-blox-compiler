// A function returned from a try statement. The search for the try statement around the `return` started at the returned
// value, so roblox-ts took that function for the one that returns: the value was dropped, or read from nothing.
export function fromTry() {
	try {
		return () => 1;
	} catch (e) {
		return undefined;
	}
}

export function fromCatch() {
	try {
		throw "x";
	} catch (e) {
		return function () {
			return 2;
		};
	}
}

export function fromFinally() {
	try {
		throw "x";
	} finally {
		return () => 3;
	}
}

export function beforeFinally(log: string[]) {
	try {
		return () => log.size();
	} finally {
		log.push("finally");
	}
}

export function nested() {
	try {
		try {
			return () => 5;
		} finally {
		}
	} catch {
		return () => 0;
	}
}

// the inner try statement is in another function, whose body is the returned value
export function inReturned() {
	try {
		return () => {
			try {
				return () => 6;
			} catch {
				return () => 0;
			}
		};
	} catch {
		return () => () => 0;
	}
}

// this one is no try statement's: a plain `return`
export function arrowBody() {
	try {
		const make = () => () => 7;
		return make();
	} catch {
		return () => 0;
	}
}

export function inLoop() {
	for (const x of [1, 2, 3]) {
		try {
			if (x === 2) return () => x;
		} catch {
			break;
		}
	}
	return () => 0;
}
