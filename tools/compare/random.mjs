// Random programs for compare.mjs: loops, switches, callbacks, conditions, functions, classes, generators and errors inside
// each other, with the names that the compiler gives its own variables. The same seed always gives the same programs.

const NAMES = "x v _ _v _k _i i j _length _result _exp _arg0 _condition _value end type table next error string script self nil then until local größe $x".split(" ");
const LISTS = ["a", "b", "o.l"];
// ends every loop and recursion at some point
const SMALLER = "if (a.size() + b.size() + o.l.size() > 60) { a.clear(); b.clear(); o.l.clear(); } if (n > 9999) n = 1;";
const FUEL = `if (++fuel > 300) break; ${SMALLER}`;
const RETURN_FUEL = "if (++fuel > 400) return 0;";

// what the generated code calls: it writes down each call, so that the order of effects shows
const HEAD = `let fuel = 0, steps = 0, n = 1;
const a = [1, 2, 3], b = [2], o = { l: [4, 1] };
const set = new Set<number>([1]), map = new Map<number, number>([[1, 2]]);
const fns: Array<() => number> = [];
let ov: number | undefined, st: string = "s";
const empty: string = "", word: string = "w", nan = (n - 1) / (n - 1);
function log(s: unknown) { if (++steps < 400) print(\`\${s}\`); }
function lim(x: number) { return x; }
const mod4 = (x: number) => ((x % 4) + 4) % 4;
const f = (x: number) => { log(\`f\${x}\`); return x + 1; };
const g = (x: number) => { log(\`g\${x}\`); return x > 1; };
const grow = (l: number[], x: number) => { l.push(x); return l; };
function pair(x: number): LuaTuple<[number, number]> { return $tuple(x, x + 1); }
const opt = (x: number) => (x % 3 === 0 ? undefined : x - 1);
const flag = (x: number) => (x % 3 === 0 ? undefined : x % 3 === 1);
interface Ob { v?: number; s?: string; b?: boolean; l: number[]; f?: (x: number) => number; next?: Ob }
const obs = new Map<number, Ob>();
function ob(x: number): Ob | undefined {
	const m = mod4(x);
	if (m === 3) return undefined;
	let y = obs.get(m);
	if (!y) {
		y = { l: [m, 5], v: m === 1 ? 0 : m === 2 ? 2 : undefined, s: m === 0 ? "" : m === 1 ? "one" : undefined };
		y.b = m === 0 ? false : m === 1 ? true : undefined;
		y.f = m === 0 ? undefined : (x) => { log(\`m\${m}\`); return x * m; };
		obs.set(m, y);
		if (m === 1) y.next = ob(2);
		if (m === 2) y.next = ob(0);
	}
	return y;
}
function count(...x: unknown[]) { return x.size(); }
const fwd = (...x: number[]) => count(...x);
const toNum = (e: unknown) => (typeIs(e, "number") ? e : -99);
function* gen(c: number) { for (let i = 0; i < c; i++) yield i; }
function* lg(name: string, c: number) {
	try {
		for (let i = 0; i < (c > 3 ? 3 : c); i++) { log(\`\${name}:\${i}\`); yield i; }
	} finally {
		log(\`\${name} closed\`);
	}
}
`;
const TAIL = `for (const v of [0, 2]) { const [ok, res] = pcall(() => run(v)); log(ok); log(res); }
for (const h of fns) log(h());
print(a.join(","), b.join(","), o.l.join(","), [...set].join(","), n);
`;

export function randomPrograms(seed, count) {
	return Array.from({ length: count }, (_, i) => ({
		topic: `random ${seed}`,
		name: String(i),
		extension: ".ts",
		code: write(Math.imul(seed + 1, 0x9e3779b1) + i),
	}));
}

function write(state) {
	// mulberry32: a number from 0 to `limit - 1`
	const r = limit => {
		state = (state + 0x6d2b79f5) | 0;
		let t = Math.imul(state ^ (state >>> 15), 1 | state);
		t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
		return Math.floor((((t ^ (t >>> 14)) >>> 0) / 4294967296) * limit);
	};
	const pick = values => values[r(values.length)];
	// one of the simple forms, or while there is depth left also one of the others
	const choose = (depth, simple, others) => pick(depth <= 0 ? simple : [...simple, ...others])();
	const some = (most, make) => Array.from({ length: r(most + 1) }, make);
	let declared = 0;

	// In `s`: the numbers that are in reach, and whether the code is in a loop, a callback or a generator, and what the
	// function around it returns.
	const withNumber = (s, name, more) => ({ ...s, nums: [name, name, ...s.nums.filter(other => other !== name)], ...more });
	// for the value of a new variable, which can't read the variable itself
	const without = (s, name) => ({ ...s, nums: s.nums.filter(other => other !== name) });
	const num = (d, s) =>
		choose(
			d,
			[() => pick(s.nums), () => pick(s.nums), () => pick(s.nums), () => String(r(5)), () => `${pick(LISTS)}.size()`, () => "n"],
			[
				() => `f(${num(d - 1, s)})`,
				() => `(${num(d - 1, s)} + ${num(d - 1, s)})`,
				() => `${list(d - 1, s)}.indexOf(${num(0, s)})`,
				() => `(${list(d - 1, s)}.indexOf(${num(0, s)}) + 1)`,
				() => `(${cond(d - 1, s)} ? ${num(d - 1, s)} : ${num(d - 1, s)})`,
				() => (s.callback ? `f(${num(d - 1, s)})` : `a.push(${items(d - 1, s)})`),
				() => `(n += ${num(0, s)})`,
				() => "n++",
				() => `${pick(["set", "map"])}.size()`,
				() => `(${list(d - 1, s)}.find(${callback(s, x => cond(0, x))}) ?? ${r(4)})`,
				() => `${list(d - 1, s)}.findIndex(${callback(s, x => cond(0, x))})`,
				() => `${list(d - 1, s)}.reduce((p, q) => p + q, ${r(3)})`,
				() => `pair(${num(0, s)})[${r(2)}]`,
				() => `(opt(${num(d - 1, s)}) ?? ${num(d - 1, s)})`,
				() => `(${num(d - 1, s)} ${pick(["||", "&&"])} ${num(d - 1, s)})`,
				() => `(ob(${num(0, s)})?.${member(d, s)} ?? ${num(d - 1, s)})`,
				() => `fwd(${some(3, () => num(d - 1, s)).join(", ")})`,
				() => `${text(d - 1, s)}.size()`,
				() => `(ov ??= ${num(d - 1, s)})`,
				() => `count(${num(0, s)}, ${text(0, s)})`,
				() => `(nan || ${num(0, s)})`,
				() => `(opt(3) ?? ${num(0, s)})`,
			],
		);
	const member = (d, s) =>
		pick([
			() => "v",
			() => "l[0]",
			() => "l.size()",
			() => `f?.(${num(d - 1, s)})`,
			() => `l.map(${callback(s, x => num(0, x))}).size()`,
			() => "next?.v",
			() => "next?.f?.(1)",
		])();
	const callback = (s, body) => {
		const first = pick(NAMES);
		const second = r(4) === 0 ? pick(NAMES.filter(name => name !== first)) : undefined;
		const inner = withNumber(second ? withNumber(s, second) : s, first, { callback: true });
		return `(${first}${second ? `, ${second}` : ""}) => ${body(inner)}`;
	};
	const list = (d, s) =>
		choose(
			d,
			[() => pick(LISTS), () => pick(LISTS)],
			[
				() => `[${items(d - 1, s)}]`,
				() => `[...${list(d - 1, s)}]`,
				() => `${list(d - 1, s)}.map(${callback(s, x => num(d - 1, x))})`,
				() => `${list(d - 1, s)}.filter(${callback(s, x => cond(d - 1, x))})`,
				() => (s.callback ? pick(LISTS) : `grow(${pick(LISTS)}, ${num(0, s)})`),
				() => `(${cond(0, s)} ? ${list(0, s)} : ${list(d - 1, s)})`,
				() => "[...set]",
			],
		);
	// a callback that adds a list to itself again and again would fill the memory
	const spread = (d, s) => (s.callback ? pick(["gen(2)", "set"]) : r(5) ? list(d, s) : "gen(2)");
	const items = (d, s) => some(3, () => (r(5) < 2 ? `...${spread(d, s)}` : num(d, s))).join(", ");
	const cond = (d, s) =>
		choose(
			d,
			[
				() => `(${pick(s.nums)} as number) ${pick(["<", ">", "===", "!==", "<=", ">="])} ${pick(["n", ...s.nums])}`,
				() => `${pick(s.nums)} % 2 === 0`,
				() => `${pick(["set", "map"])}.size() ${pick(["> 0", "=== 0", "!== 0", ">= 1", "< 1", "> 1"])}`,
				() => `${pick(LISTS)}.indexOf(${pick(s.nums)}) ${pick(["!== -1", "=== -1", ">= 0", "< 0", "> -1", "> 0"])}`,
				() => `${pick(LISTS)}.isEmpty()`,
				() => `${pick(LISTS)}.includes(${pick(s.nums)})`,
			],
			[
				() => `!(${cond(d - 1, s)})`,
				() => `(${cond(d - 1, s)} ${pick(["&&", "||"])} ${cond(d - 1, s)})`,
				() => `${list(d - 1, s)}.${pick(["some", "every"])}(${callback(s, x => cond(d - 1, x))})`,
				() => `${num(d - 1, s)} ${pick(["<", ">"])} ${num(d - 1, s)}`,
				() => `g(${num(d - 1, s)})`,
				() => `!!(${pick(s.nums)} && ${cond(0, s)})`,
				() => `!!${num(d - 1, s)}`,
				() => `(!${text(d - 1, s)} || ${cond(0, s)})`,
				() => `!(${num(d - 1, s)} && ${text(d - 1, s)})`,
				() => `(flag(${num(d - 1, s)}) ?? ${cond(d - 1, s)})`,
				() => `!ob(${num(0, s)})?.${pick(["s", "v", "b", "next", "f", "l[1]"])}`,
				() => `!!(opt(${num(0, s)}) && ${text(0, s)})`,
				() => `!!(${text(0, s)} && (opt(${num(0, s)}) || ${cond(0, s)}))`,
				() => `(ob(${num(0, s)})?.b ?? ${cond(0, s)})`,
				() => `!!(nan || ${text(0, s)})`,
				() => `!!(ov && ${cond(0, s)})`,
			],
		);
	const text = (d, s) =>
		choose(
			d,
			[() => "empty", () => "word", () => "st", () => `\`${pick(["", "z"])}\${${num(0, s)}}\``],
			[
				() => `(${text(d - 1, s)} ${pick(["||", "&&"])} ${text(d - 1, s)})`,
				() => `(ob(${num(0, s)})?.s ?? ${text(0, s)})`,
				() => `(${cond(0, s)} ? ${text(0, s)} : ${text(d - 1, s)})`,
				() => `(${text(0, s)} + ${num(d - 1, s)})`,
				() => `${list(d - 1, s)}.join("${pick(["", ",", "-"])}")`,
			],
		);

	const effect = s => pick(["f(2)", "a.push(1)", "g(3)", "log(4)", s.callback ? "b.push(...set)" : "b.push(...a)", "o.l.unshift(9)", "(set.clear(), set.add(5))"]);
	const small = s =>
		pick([
			() => `log(${num(1, s)});`,
			() => `n += ${num(0, s)};`,
			() => `${pick(LISTS)}.push(${items(1, s)});`,
			() => `${pick(LISTS)}.unshift(${items(0, s)});`,
			() => `set.clear(), set.add(${num(0, s)});`,
			() => `map.clear(), map.set(${num(0, s)}, ${num(0, s)});`,
			() => `set.delete(${num(0, s)});`,
			() => `fns.push(() => ${pick(s.nums)});`,
		])();
	const statements = (d, s) => [statement(d, s), ...some(2, () => statement(d, s))].join(" ");
	const block = (d, s) => `{ ${statements(d, s)} }`;
	const loop = (d, s) => `{ ${FUEL} ${statements(d, { ...s, loop: true })} }`;
	const anything = (d, s) => pick([num, text, cond])(d, s);
	const body = (s, name) => ({ nums: [name, ...s.nums], loop: false, returns: "number" });

	function statement(d, s) {
		if (s.generator && r(4) === 0) {
			return pick([
				() => `yield ${num(1, s)};`,
				() => `yield* ${list(1, s)};`,
				() => `yield* lg("y${++declared}", ${num(0, s)});`,
				() => `{ const got: number | undefined = yield ${num(0, s)}; log(got ?? "no"); }`,
				() => `if (${cond(1, s)}) return ${num(0, s)};`,
			])();
		}
		return choose(
			d,
			[
				() => small(s),
				() => small(s),
				() => small(s),
				() => `${anything(1, s)} ${pick(["&&", "||"])} ${effect(s)};`,
				() => `${anything(1, s)} ? ${effect(s)} : ${pick(["f(4)", "b.push(...set, 2)", "undefined"])};`,
				() => `flag(${num(0, s)}) ?? ${effect(s)};`,
				() =>
					`${pick(LISTS)}.forEach(${callback(s, x =>
						pick([
							() => `f(${num(1, x)})`,
							() => `${cond(0, x)} && ${pick(LISTS)}.push(${num(0, x)})`,
							() => `(n += ${num(0, x)})`,
							() => `${pick(LISTS)}.push(${items(0, x)})`,
							() => `fns.push(() => ${pick(x.nums)})`,
							() => `(${cond(0, x)} ? f(${num(0, x)}) : g(${num(0, x)}))`,
							() => "n++",
						])(),
					)});`,
				() => `${pick(["set", "map"])}.forEach(${callback(s, x => pick([() => `f(${num(0, x)})`, () => `${cond(0, x)} && f(${num(0, x)})`])())});`,
				() => (s.loop ? `if (${cond(1, s)}) ${pick(["continue", "continue", "break"])};` : small(s)),
				() => (s.returns ? `if (${cond(1, s)}) return${s.returns === "number" ? ` ${num(1, s)}` : ""};` : small(s)),
				() => `{ const [t, u] = pair(${num(1, s)}); log(t + u); }`,
				() => {
					const name = pick(NAMES);
					return `{ const ${name} = ${num(1, without(s, name))}; ${small(withNumber(s, name))} }`;
				},
			],
			[
				() => {
					const name = pick(["i", "j", "k", "_i", "x"]);
					const inner = withNumber(s, name);
					const end = pick([() => String(2 + r(3)), () => `lim(${2 + r(3)})`, () => "math.min(4, a.size())", () => `4 && ${cond(0, inner)}`])();
					return `for (let ${name} = ${r(2)}; ${name} < ${end}; ${pick([`${name}++`, `${name}++`, `${name} += 2`, `${name}++, n++`, `f(${name}++)`])}) ${loop(d - 1, inner)}`;
				},
				() => {
					const name = pick(NAMES);
					const values = pick([() => `[...${list(1, without(s, name))}]`, () => "[1, 2, 3]", () => `${list(1, without(s, name))}.map((x) => x)`])();
					return `for (const ${name} of ${values}) ${loop(d - 1, withNumber(s, name))}`;
				},
				() => {
					const name = pick(NAMES);
					return `for (const ${name} of lg("g${++declared}", ${num(0, without(s, name))})) ${loop(d - 1, withNumber(s, name))}`;
				},
				() => `do ${loop(d - 1, s)} while (${anything(1, s)} && n < 40);`,
				() => `while (${anything(1, s)} && ${cond(0, s)}) ${loop(d - 1, s)}`,
				() => switchOf(d - 1, s),
				() => switchOf(d - 1, s),
				() => `if (${anything(1, s)}) ${block(d - 1, s)}`,
				() => `if (${anything(1, s)}) ${block(d - 1, s)} else ${block(d - 1, s)}`,
				() => `if (${anything(1, s)}) ${block(d - 1, s)} else if (${anything(1, s)}) ${block(d - 1, s)}`,
				() => {
					const name = pick(NAMES);
					return `${pick(LISTS)}.forEach((${name}) => ${block(Math.min(d, 1) - 1, withNumber(s, name, { loop: false, returns: "nothing", callback: true, generator: false }))});`;
				},
				() => {
					const name = pick(NAMES);
					return `{ ${pick(["const", "let"])} ${name} = ${num(2, without(s, name))}; ${statements(d - 1, withNumber(s, name))} }`;
				},
				() => {
					const name = pick(NAMES);
					return `{ const ${name} = ${list(2, without(s, name))}; log(${name}.join("/")); fns.push(() => ${name}.size()); }`;
				},
				() => `${pick([() => `ov ??= ${num(1, s)}`, () => `ov ||= ${num(1, s)}`, () => `ov &&= ${num(1, s)}`, () => `ov = opt(${num(1, s)})`, () => `st ||= ${text(1, s)}`, () => `st &&= ${text(1, s)}`, () => `st = ${text(1, s)}`])()}; log(\`\${st}\${ov ?? "-"}\`);`,
				() => {
					const name = pick(NAMES);
					const x = without(s, name);
					return `{ const ${name} = { p: ${num(1, x)}, q: ${list(1, x)}, s: ${text(1, x)}, t: { u: ${num(1, x)}, w: () => ${num(0, x)} } }; log(${name}.p + ${name}.q.size() + ${name}.t.u + ${name}.t.w() + ${name}.s); }`;
				},
				() => `ob(${num(0, s)})?.${pick([() => `f?.(${num(1, s)})`, () => `l.push(${items(0, s)})`, () => `l.forEach(${callback(s, x => `f(${num(0, x)})`)})`, () => `next?.l.unshift(${num(0, s)})`, () => "f?.(n++)"])()};`,
				() => {
					const name = `r${++declared}`;
					const rest = pick(["args", "end", "table"]);
					return `{ const ${name} = (...${rest}: number[]) => fwd(...${rest}); log(${name}(${some(3, () => num(1, s)).join(", ")})); }`;
				},
				() => `try { ${statements(d - 1, s)} if (${cond(1, s)}) throw ${num(1, s)}; } catch (e) { const x = toNum(e); log(x); ${statements(d - 1, withNumber(s, "x"))} }`,
				() => `try ${block(d - 1, s)} finally { log("finally ${++declared}"); }`,
				() => {
					const name = `h${++declared}`;
					const definition = `function ${name}(q: number): number { ${RETURN_FUEL} ${statements(d - 1, body(s, "q"))} return q + ${num(0, s)}; }`;
					const use = `log(${name}(${num(0, s)}));`;
					return r(3) ? `{ ${use} ${definition} }` : `{ ${definition} ${use} }`;
				},
				() => {
					const name = `c${++declared}`;
					return `{ const ${name} = (q: number): number => { ${RETURN_FUEL} if (q > 3) return ${name}(3); ${statements(d - 1, body(s, "q"))} return ${num(1, body(s, "q"))}; }; log(${name}(${r(5)})); }`;
				},
				() => {
					const name = `z${++declared}`;
					return `{ const ${name} = (q: number) => { try { ${statements(d - 1, body(s, "q"))} return ${num(1, body(s, "q"))}; } catch { return ${pick(["-1", "undefined", "q"])}; } }; log(${name}(${num(0, s)}) ?? "none"); }`;
				},
				() => {
					const name = `y${++declared}`;
					const definition = `function* ${name}(q: number, ...more: number[]): Generator<number, number | undefined, number | undefined> { ${RETURN_FUEL} ${r(3) ? "" : "yield* more; "}${statements(d - 1, { ...body(s, "q"), generator: true })} return undefined; }`;
					const use = pick([
						() => `log([...${name}(${num(0, s)})].size());`,
						() => `for (const w of ${name}(${num(0, s)}, 1, 2)) { ${FUEL} log(w); ${r(2) ? `if (${cond(0, s)}) break;` : ""} }`,
						() => `{ const it = ${name}(${num(0, s)}, 3); log(it.next().value ?? "none"); log(it.next(4).value ?? "none"); }`,
					])();
					return r(2) ? `{ ${use} ${definition} }` : `{ ${definition} ${use} }`;
				},
				() => {
					const name = `C${++declared}`;
					return `{ class ${name} { l = [...${pick(LISTS)}, ${num(0, s)}]; m = this.l.map(${callback(s, x => num(0, x))}); t = ${num(1, s)}; constructor(${pick(["n", "x", "end"])}: number, ...rest: number[]) { this.l.push(...rest); } sum() { return this.l.size() + this.m.size() + this.t; } } log(new ${name}(${num(0, s)}, 1, 2).sum()); }`;
				},
			],
		);
	}
	function switchOf(d, s) {
		const operand = pick([() => `mod4(${num(1, s)})`, () => `${pick(s.nums)} as number`, () => "a.size()", () => "set.size()"])();
		const labels = ["0", "1", "2", "3", "4"];
		const clauses = Array.from({ length: 2 + r(3) }, () => {
			const label = labels.splice(r(labels.length), 1)[0];
			const end = pick(["break;", "break;", s.loop ? "continue;" : "break;", s.returns === "number" ? `return ${num(0, s)};` : "break;", ""]);
			return `case ${r(8) ? label : `lim(${label})`}: ${r(5) ? block(d, s) : ""} ${end}`;
		});
		if (r(3)) {
			const i = r(clauses.length);
			clauses[i] = clauses[i].replace(/^case .*?: /, "default: ");
		}
		return `switch (${operand}) { ${clauses.join(" ")} }`;
	}

	const inside = { nums: ["p", "n"], loop: false, returns: "number" };
	const lines = Array.from({ length: 3 + r(4) }, () => `\t${SMALLER}\n\t${statement(2, inside)}\n`);
	return `${HEAD}function run(p: number): number {\n${lines.join("")}\treturn n;\n}\n${TAIL}`;
}
