// Lists made of other lists: rbxts-rs 0.3.1 used `table.clone`, which copies more than the values.

type Tagged = number[] & { tag?: string };

export function onlyValues() {
	const list = [1, 2] as Tagged;
	list.tag = "original";
	setmetatable(list, { __metatable: "locked", __newindex: () => error("read only") } as never);
	const copy = [...list] as Tagged;
	const longer = [...list, 3] as Tagged;
	copy[2] = 5;
	return [copy.size(), copy.tag, longer.size(), longer.tag];
}

export function evaluationOrder() {
	const log: string[] = [];
	const one = (text: string) => {
		log.push(text);
		return text;
	};
	const many = (...texts: string[]) => {
		log.push(`(${texts.join("")})`);
		return texts;
	};
	let n = 0;
	const built = [one("a"), ...many("b", "c"), `${n++}`, one("d"), ...many(), ...many("e"), `${n++}`, `${n}`];
	return [built.join(" "), log.join(" ")];
}

export function listThatChanges() {
	const list = [1];
	const add = (value: number) => {
		list.push(value);
		return list;
	};
	return [[...list, ...add(2), ...list].join(), [...list, add(3).size(), ...list].join(), [0, ...add(4), 0].join()];
}

export function firstValueWithStatements() {
	let n = 5;
	return [[n++, ...[1, 2], n].join(), [(n = 3), n, ...[n]].join(), [(n += 1), n++, ...[n], n].join()];
}

export function otherIterables() {
	const letters = [..."ab", "c", ...new Set(["d"]), "e", ..."fg", "h"];
	return [letters.join(""), [0, ..."ab"].size(), [...[1, 2], ..."a", ...[3], 4].join("")];
}

declare function pair(): LuaTuple<[number, number]>;

export function tuples() {
	return [[...pair()].join(), [...pair(), 3].join(), [0, ...pair(), ...pair(), 3].join()];
}
