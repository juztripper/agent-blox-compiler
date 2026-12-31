// `a?.b` is `a and a.b`. A receiver that isn't a variable, or that is assigned to in between, is read once into a local.
interface Item {
	count: number;
	flag?: boolean;
	inner: { value?: { deep: number }; list: number[]; get(): number };
	callback?: (n: number) => number;
	method(n: number): number;
	optional?(n: number): number;
}
const make = (): Item => ({
	count: 1,
	flag: false,
	inner: { value: { deep: 7 }, list: [1, 2], get: () => 3 },
	callback: n => n + 1,
	method(n: number) {
		return this.count + n;
	},
	optional(n: number) {
		return this.count * 10 + n;
	},
});

export function values(isThere: boolean) {
	const item = isThere ? make() : undefined;
	return [
		item?.count ?? "none",
		item?.inner.value?.deep ?? "none",
		item?.inner.get() ?? "none",
		item?.method(2) ?? "none",
		item?.callback?.(1) ?? "none",
		item?.optional?.(3) ?? "none",
		item?.inner["list"]?.[1] ?? "none",
		item?.inner.list.map(value => value * 2)[1] ?? "none",
		item?.flag ?? "none",
	];
}

export function statements(isThere: boolean) {
	const log: string[] = [];
	const object = {
		say: () => log.push("say"),
		shout(this: object) {
			log.push("shout");
		},
	} as { say: () => void; shout?(): void; whisper?: () => void };
	const target = isThere ? object : undefined;
	target?.say();
	target?.shout?.();
	target?.whisper?.();
	object.shout?.();
	object.whisper?.();
	(isThere ? log : undefined)?.push("a", "b");
	return log.join(" ");
}

export function conditions(item?: { ok(): boolean; name: string }) {
	if (item?.ok()) return "ok";
	if (!item?.name) return "no name";
	return "named";
}

// what a `?.` reads stays the same, whatever the rest of the chain does
export function assignedInBetween() {
	let count = 0;
	const get = () => {
		count++;
		return { item: { count } as { count: number } | undefined };
	};
	const once = [get()?.item?.count, count];
	let list = [1, 2] as number[] | undefined;
	const drop = () => {
		list = undefined;
		return 1;
	};
	const second = list?.[drop()];
	let call = ((n: number) => n) as ((n: number) => number) | undefined;
	const clear = () => {
		call = undefined;
		return 5;
	};
	const called = call?.(clear());
	return [...once, second, list === undefined, called, call === undefined];
}

// `false` is not `undefined`
export function falseReceiver() {
	const read = <T extends { v: number } | undefined>(value: T) => value?.v ?? "none";
	return [read({ v: 1 }), read(undefined)];
}

export function tuples(isThere: boolean) {
	const object = isThere ? { pair: () => $tuple(1, 2) } : undefined;
	const pair = object?.pair();
	const text = isThere ? "k=v" : undefined;
	const match = text?.match("(%a)=(%a)");
	return [pair?.[0] ?? 0, pair?.[1] ?? 0, match?.[1] ?? "none"];
}

export function shortCircuit() {
	let count = 0;
	const key = () => {
		count++;
		return "value" as const;
	};
	const nothing = undefined as { value: { list: number[] } } | undefined;
	nothing?.[key()].list.push(count++);
	const value = nothing?.[key()].list[count++];
	const lastCall = undefined as { inner: { call?: () => { value: number }; list: number[] } } | undefined;
	const values = [lastCall?.inner.call?.().value, lastCall?.inner.list.map(n => n)[0], lastCall?.inner.call?.().value];
	return [count, value === undefined, values.size()];
}
