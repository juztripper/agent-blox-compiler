// `??` is `or` where no value on its left can be `false`, and one check of `??`, `||` or `&&` is an `if` expression.
const nothing = undefined as number | undefined;
const nan = 0 / 0;

export function numbersAndStrings(count?: number, name?: string) {
	const from = new Map<string, number>([["zero", 0]]);
	return [count ?? 1, name ?? "none", from.get("zero") ?? 2, from.get("one") ?? 3, nothing ?? count ?? 4, (count ?? 0) + 1];
}

export function falseStays() {
	interface Anything {}
	const flag = (value?: boolean) => value ?? true;
	const unknowns = (value: unknown) => value ?? true;
	const anything = (value?: Anything) => value ?? true;
	const some = (value: defined | undefined) => value ?? true;
	const generic = <T,>(value: T, other: T) => value ?? other;
	const rest = <T,>(value: Exclude<T, string>) => value ?? true;
	const member = <T, K extends keyof T>(value: T, key: K) => value[key] ?? true;
	return [
		flag(false),
		unknowns(false),
		anything(false),
		some(false),
		generic<unknown>(false, true),
		rest<boolean>(false),
		member({ a: false }, "a"),
	];
}

export function undefinedOnly() {
	const flag = (value?: boolean) => value ?? true;
	const generic = <T,>(value: T, other: T) => value ?? other;
	return [flag(), flag(true), generic<unknown>(undefined, 5), nothing ?? false];
}

export function truthiness(name: string, count: number) {
	const missing: Record<string, string> = {};
	const values = [name || "none", count || 5, nan || 6, missing.a || "missing", name && 1, count && 2];
	const nested = [(count || 1) + 1, `${name || "x"}`, !(name || count), (name && count) || "both"];
	return [...values, ...nested];
}

export function order() {
	const log: string[] = [];
	const say = (word: string, value?: number) => {
		log.push(word);
		return value;
	};
	let count = 0;
	const both = (say("a") ?? say("b", 0) ?? say("c")) !== undefined && say("d", 1);
	const before = [count ?? 5, (count++, nothing) ?? count, nothing ?? ++count];
	let changing = 1;
	const change = () => (changing += 10);
	const sums = [changing + (nothing ?? change()), changing * (nothing || change())];
	return [log.join(""), both, ...before, ...sums];
}

export function afterLoop(list: number[]) {
	const found = list.find(value => value > 5) ?? -1;
	const any = list.some(value => value > 5) || "none";
	const all = list.map(value => value + 1).size() > 0 && found;
	return [found, any, all];
}
