// Expressions whose value is unused: `&&`, `||`, `??`, `?:` and `,` are statements, not values that are stored.

export function logical(n: number, text: string | undefined) {
	const log: string[] = [];
	const add = (s: string) => {
		log.push(s);
		return s !== "false";
	};
	n > 1 && add("and");
	n > 1 || add("or");
	text ?? add("coalesce");
	// 0, NaN and "" are falsy
	n && add("n");
	text && add("text");
	text || add("no text");
	add("false") && add("never");
	add("false") || add("a") || add("never");
	(add("b") && add("false")) || add("c");
	n > 0 && (add("d") ? add("e") : add("never"));
	return log.join(" ");
}

export function writes(flag: boolean) {
	let a = 1;
	let b = 2;
	const box: { value?: number; list?: number[] } = {};
	const seen = new Map<string, number>();
	flag && a++;
	flag || (b = 10);
	flag ? (a += 10) : b--;
	flag ? undefined : (box.value ??= 5);
	flag && ([a, b] = [b, a]);
	flag && seen.set("key", a);
	flag && (box.list ??= []).push(a, b);
	box.list && box.list.push(3);
	box.list?.push(4);
	a++, b++;
	const last = (a++, b);
	return [a, b, last, box.value ?? "none", seen.size(), box.list?.join(" ") ?? "no list"];
}

export function callbacks() {
	const log: number[] = [];
	const list = [1, 2, 3];
	list.forEach((x) => x > 1 && log.push(x));
	list.forEach((x) => (x > 2 ? log.push(x * 10) : undefined));
	list.forEach((x) => void log.push(-x));
	return log;
}

// what is thrown away still runs, once
export function effects() {
	const log: string[] = [];
	const pair = (): LuaTuple<[number, boolean]> => {
		log.push("pair");
		return $tuple(1, true);
	};
	const yes = () => {
		log.push("yes");
		return true;
	};
	yes() && pair();
	yes() ? 1 : 2;
	yes() && undefined;
	void pair();
	log.isEmpty();
	yes() === true;
	return log.join(" ");
}

// what takes these functions says that they return nothing, so `void` needs no `return nil`; `read` returns `undefined`
export function voidHandlers() {
	const log: number[] = [];
	const add = (x: number) => log.push(x);
	const handlers: { click: (x: number) => void; close?: () => void; read: () => undefined } = {
		click: (x) => void add(x),
		close: () => void add(2),
		read: () => void add(3),
	};
	handlers.click(1);
	handlers.close?.();
	return [handlers.read() === undefined, ...log];
}
