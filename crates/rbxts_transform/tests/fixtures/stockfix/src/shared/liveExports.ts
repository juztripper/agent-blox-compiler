// An import of a variable that its module changes later has the new value. roblox-ts copies the variable when the module
// loads, leaves out all but one export of a variable with two (`early`), and lets `export *` replace other exports.
import last, { alsoEarly, change, count, early, level, lives, loadedAll, lose, read, step } from "./liveModule";
import * as index from "./liveIndex";

export function live() {
	const later = () => count;
	const before = [count, last, read()];
	const text = `${count}${(change(), count)}`;
	return [...before, text, count, later(), last, read(), { count }.count];
}

export function loaded() {
	return [early, alsoEarly, step];
}

export function star() {
	return [index.own, index.named, index.other, index.early, index.default];
}

export function patterns() {
	const before = [lives, loadedAll, level];
	lose();
	return [...before, lives, level];
}
