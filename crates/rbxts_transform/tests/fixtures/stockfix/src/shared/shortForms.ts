// Parentheses, `tostring` and tables that Luau doesn't need.
enum Early {
	A = 7,
	B,
}
enum Values {
	"two words" = 1,
	end = 1,
	Below = -1,
	Half = 0.5,
	Shifted = 1 << 3,
}
enum Mixed {
	Text = "text",
	Number = 2,
	Computed = "abc".size(),
}
const four = () => 4;
// a member that names another one
enum Related {
	base = four(),
	next = base + 1,
	end = next * four(),
	last = end + [base].size(),
}
enum type {
	a = four(),
	b = a + 1,
}

export function related() {
	return [Related.base, Related.next, Related.end, Related.last, Related[5], type.b];
}

export function enums() {
	return [
		Early.B,
		Early[7],
		Values["two words"],
		Values[1],
		Values[-1],
		Values[0.5],
		Values[8],
		Mixed.Text,
		Mixed[2],
		Mixed[3],
	];
}

export function parentheses(a: number, b: number, c: number) {
	const get = () => ({ value: a, next: () => ({ value: b }) });
	const pair = () => $tuple(1, 2);
	const none = (value?: number) => value;
	const only = [(pair())[1], (none()) ?? 0].size();
	const numbers = [
		(get()).value,
		(get().next()).value,
		((a + b) * c),
		(a + (b - c)),
		(a - b) - c,
		(a ** b) ** c,
		a ** (b ** c),
		(-a) ** 2,
		-(-a),
		(a * b) % c,
		(a > b ? a : b) + 1,
	];
	const truths = [(a < b) === (b < c), !(a === b), a > b ? (b > c ? 1 : 2) : 3];
	return [...numbers, only, ...truths];
}

export function concatenation(count: number, list: number[]) {
	let text = "n" + (count + 1) + count + 5 + list.size() + -count;
	text += count * 2;
	const missing = list[10];
	return text + missing;
}

export function returns() {
	const log: string[] = [];
	const early = (value: number) => {
		if (value > 1) return;
		log.push(`${value}`);
	};
	const value = (count: number): number | undefined => {
		if (count > 1) return;
		return count;
	};
	[1, 2, 0].forEach(early);
	[5, 6].forEach(item => {
		log.push(`${item}`);
		return;
	});
	const guarded = () => {
		try {
			if (log.size() > 0) return;
		} finally {
			log.push("finally");
		}
		log.push("never");
	};
	guarded();
	return [log.join(" "), value(1), value(2) === undefined, (early(9) as unknown) === undefined];
}
