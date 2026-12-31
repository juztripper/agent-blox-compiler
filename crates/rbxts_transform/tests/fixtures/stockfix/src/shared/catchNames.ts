// A catch variable whose name Luau keeps for itself, or that hides a global the compiled code calls. roblox-ts wrote
// the name as it was: `throw error` called the caught value, and `catch (end)` crashed the compiler.
interface Failure {
	code: number;
}
const codeOf = (value: unknown) => (value as Failure).code;

function fail(code: number): never {
	throw { code };
}

// `throw` is `error(…)`
export function rethrow() {
	try {
		try {
			fail(1);
		} catch (error) {
			throw error;
		}
	} catch (e) {
		return codeOf(e);
	}
}

// macros use `table`, `string` and `unpack`
export function macros() {
	const log: string[] = [];
	try {
		fail(2);
	} catch (table) {
		log.push(`table ${codeOf(table)}`);
	}
	try {
		fail(3);
	} catch (string) {
		log.push(`string ${codeOf(string)}`.upper());
	}
	return log;
}

// the compiled code calls `tonumber` for a numeric key that it doesn't know
export function digit(index: `${number}`) {
	try {
		fail(20);
	} catch (tonumber) {
		return `${codeOf(tonumber)} ${"abc"[index]}`;
	}
}

export function keywords() {
	const codes: number[] = [];
	try {
		fail(4);
	} catch (end) {
		codes.push(codeOf(end));
	}
	try {
		fail(5);
	} catch ($e) {
		codes.push(codeOf($e));
	}
	try {
		fail(6);
	} catch ($) {
		codes.push(codeOf($));
	}
	try {
		fail(7);
	} catch (été) {
		codes.push(codeOf(été));
	}
	return codes;
}

// written, captured and named by a shorthand property, which keeps its key
export function uses() {
	try {
		fail(8);
	} catch (error) {
		const read = () => error;
		const before = { error };
		error = { code: 9 };
		return [codeOf(before.error), codeOf(read())];
	}
}

// next to names that a temporary could take, and nested
export function nested() {
	const _error = 10;
	try {
		fail(11);
	} catch (error) {
		const _error_1 = 12;
		try {
			fail(13);
		} catch (error) {
			return [codeOf(error), _error, _error_1];
		} finally {
			if (codeOf(error) !== 11) return "the outer variable was lost";
		}
	}
}

// a name of the program's own stays
export function ordinary() {
	try {
		fail(14);
	} catch (err) {
		return codeOf(err);
	}
}
