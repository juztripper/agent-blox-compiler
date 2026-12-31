// Where only the truth matters, each operand of `&&`, `||` and `!` has the checks that its type needs.
type Values = [count: number | undefined, name: string | undefined, flag: boolean | undefined];

export function truth(...[count, name, flag]: Values) {
	let seen = "";
	const see = (letter: string) => {
		seen += letter;
	};
	if (count && name) see("a");
	if (count || name) see("b");
	if (!count) see("c");
	if (!(count && flag)) see("d");
	if ((count || flag) && name) see("e");
	if (count || (flag && name)) see("f");
	if (!count || !name) see("g");
	if (!!count) see("h");
	if (count ? name : flag) see("i");
	if ((count ?? 1) && flag) see("j");
	if (flag ?? name) see("k");
	if (flag ?? true) see("l");
	if (!(flag ?? false)) see("m");
	if (flag ?? (count && name)) see("n");
	if (flag ?? count === 1) see("o");
	if (!(count === 1) && !(name !== "a")) see("p");
	let turns = 0;
	while (count && name && turns < 2) turns++;
	do {
		turns++;
	} while (turns < 5 && (count || flag));
	for (let i = 0; i < 2 && (name || flag); i++) turns++;
	return seen + turns;
}

export function values(count: number, name: string) {
	return [!count, !!name, !(count || name), !count && name, !(count && name) === true];
}

export function statementsInBetween(list: number[]) {
	let steps = 0;
	const step = (value: number | string | undefined) => {
		steps++;
		return value;
	};
	const object = { zero: 0, one: 1 };
	const seen: string[] = [];
	if (step(1) && steps++ && step("")) seen.push("no");
	if (step(0) || list.some(value => value > 2) || steps++) seen.push("some");
	if (object.one && object.zero) seen.push("no");
	if (object.zero || object.one) seen.push("one");
	if (!object.zero && !(object.one && steps++ > 100)) seen.push("steps");
	while (list.size() && object.one) list.pop();
	if (!list.size() && !(list.size() - 0)) seen.push("empty");
	return [seen.join(" "), steps];
}

export function numbers(list: number[], count: number) {
	const seen: number[] = [];
	if (list.size()) seen.push(1);
	if (list.size() - 1) seen.push(2);
	if (count & 1) seen.push(3);
	if (count % 2) seen.push(4);
	if (count - 3) seen.push(5);
	if (`${count}`) seen.push(6);
	return [...seen, list.size() || "none", list.size() && "some"];
}
