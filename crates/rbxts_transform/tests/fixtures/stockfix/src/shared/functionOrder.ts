//!strict
// JavaScript has the functions of a block ready when the block starts. roblox-ts declares only the name early, so a
// function called above its declaration was nil, and one below a `return` was never written.

// `main` and what it calls go before this
const loaded = main();

/** calls two helpers, one of them declared below it */
function main() {
	return `main ${setup()}`;
}

/** @param a a number */
function twice(a: number): number;
/** @param a a string */
function twice(a: string): string;
function twice(a: number | string) {
	return typeIs(a, "number") ? a * 2 : a + a;
}

function setup() {
	return `setup ${twice(2)} ${twice("a")}`;
}

export function atLoad() {
	return [loaded, value.start(), Defaults.level, new Counter().next()];
}

// a table of functions that are declared below it
const value = { start: starter };
function starter() {
	return Settings.name;
}
const Settings = { name: "settings" };

namespace Defaults {
	export const level = makeLevel();
	function makeLevel() {
		return base() + 1;
	}
}
function base() {
	return 10;
}

class Counter {
	static first = base() + 1;
	next() {
		return Counter.first + step();
	}
}
function step() {
	return 100;
}

export function afterReturn(kind: string) {
	if (kind === "early") {
		return early();
	} else if (kind === "table") {
		return api;
	}
	for (const i of [1, 2, 3]) {
		if (i === 2) {
			return inLoop();
			function inLoop() {
				return `in loop ${i} ${early()}`;
			}
		}
	}
	return "unreachable";

	function early() {
		return `early ${isEven(4)} ${isOdd(4)}`;
	}
	function isEven(n: number): boolean {
		return n === 0 ? true : isOdd(n - 1);
	}
	function isOdd(n: number): boolean {
		return n === 0 ? false : isEven(n - 1);
	}
}
const api = "api";

// a function that stays below a closure is ready when the closure is first called
export function calledLater() {
	const log: string[] = [];
	const show = (s: string) => write(s);
	log.push("first");
	show("second");
	const size = 2;
	show(`size ${size}`);
	function write(s: string) {
		log.push(s);
	}
	return log;
}

// the variables that a moved function uses are declared before it
export function usesLaterVariables() {
	const log: string[] = [];
	record();
	const constant = 1;
	let count = 0;
	const [first, second] = [3, 4];
	record();
	count += 1;
	record();
	return log;

	function record() {
		const known = constant as number | undefined;
		log.push(known === undefined ? "none" : `${known} ${count} ${first} ${second}`);
	}
}

export function perIteration() {
	const functions: Array<() => number> = [];
	for (let i = 0; i < 3; i++) {
		functions.push(get);
		const scaled = i * 10;
		function get() {
			return i + scaled;
		}
	}
	return functions.map((f) => f());
}

// a switch is one scope: its functions are ready in every clause
export function inSwitch(kind: number) {
	const log: string[] = [];
	switch (kind) {
		case 1:
			show("one");
			break;
		case 2:
			const own = "own";
			function show(s: string) {
				log.push(s, own ?? "nothing", `${depth(2)}`);
			}
			show("two");
			break;
		case label(3):
			log.push("three");
			break;
		default:
			show("default");
			function label(n: number) {
				return n;
			}
			function depth(n: number): number {
				return n === 0 ? 0 : 1 + depth(n - 1);
			}
	}
	return log;
}

export function inConstructor() {
	const log: string[] = [];
	class Base {
		constructor(readonly size: number) {}
	}
	class Box extends Base {
		area = this.size * this.size;
		constructor(size: number) {
			super(double());
			log.push(describe(this.area));
			function double() {
				return size * 2;
			}
			function describe(area: number) {
				return `${size} ${area}`;
			}
		}
	}
	new Box(3);
	return log;
}

export function* generated() {
	yield one();
	function one() {
		return 1;
	}
}

// nothing calls `below` before its declaration, so it stays there
export function unchanged() {
	const caller = () => below();
	class Caller {
		call() {
			return below();
		}
	}
	function below() {
		return "below";
	}
	return [caller(), new Caller().call()];
}

// a global that is declared below its use stays a global
export function usesGlobal() {
	return globalBelow(1);
}
declare function globalBelow(n: number): number;

// JavaScript loads all imports first, also those below the code that uses them
export function usesLaterImports() {
	return [atOnce, throughFunction, throughConstant];
}
const read = () => firstOf.reads([7], 0)[0];
const atOnce = reads([8], 0)[0];
const throughFunction = describe(9);
const throughConstant = read();
function describe(n: number) {
	return `first ${reads([n], 0)[0]}`;
}
import { reads } from "./arrayLikes";
import * as firstOf from "./arrayLikes";

// a function above an import reads what its module has by then, not a copy from when it loaded
export function readsLiveImport() {
	const before = now();
	addOne();
	return now() - before;
}
const now = () => counted;
import { addOne, counted } from "./liveCounter";
