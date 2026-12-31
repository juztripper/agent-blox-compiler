//@ 1
//= fixed: `default` before other cases
function f(x:number){ switch(x){ case 1: print("1"); default: print("d"); case 2: print("2"); break; case 3: print("3") } } f(1);f(2);f(3);f(4);

//@ 2
//= fixed: `continue` in a `switch` continues the loop
for(let i=0;i<5;i++){ switch(i){ case 1: continue; case 2: { if(i===2) break; print("no") } case 3: break; default: print("def",i) } print("after",i) }

//@ 3
function g(n:string){print("eval",n);return n} switch("b"){ case g("a"): print(1); case g("b"): print(2); case g("c"): print(3); }

//@ 4
//= kept: a variable of another clause can be set before its declaration
function f(x:number){ switch(x){ case 0: let y=5; print(y); case 1: y=7; print(y); break; case 2: { const y=1; print(y)} } } f(0);f(1);f(2);

//@ 5
//= fixed: `default` before other cases
function f(x: number){ switch(x){ case 1: case 2: { return "12" } default: case 3: return "d3" } } print(f(1),f(2),f(3),f(4));

//@ 6
let q=1; switch(q++){ case q: print("q",q); break; case 1: print("one",q); }

//@ 7
//= fixed: `continue` in a `switch` continues the loop
function f(x:number){ while(true){ switch(x){ case 1: x++; continue; case 2: x++; break; case 3: return x; } print("loop",x) } } print(f(1));

//@ 8
//= fixed: `default` before other cases
function f(x:number){ switch(x){ default: print("d"); break; case 1: print("1") } } f(1); f(2);

//@ 9
const fs:(()=>number)[]=[]; for(let i=0;i<4;i++){ switch(i){ case 1: { fs.push(()=>i); i++; break } default: fs.push(()=>i) } } print(fs.map(f=>f()).join(","));

//@ 10
//= fixed: `continue` in a `switch` continues the loop
const fs:(()=>number)[]=[]; for(let i=0;i<4;i++){ switch(i){ case 1: i++; fs.push(()=>i); continue; default: fs.push(()=>i) } print("post",i) } print(fs.map(f=>f()).join(","));

//@ 11
function f(x:number){ switch(x){ case 1: if(x>0) return "a"; break; case 2: return "b" } return "c" } print(f(1),f(2),f(3));

//@ 12
function f(x:number){ do { switch(x){ case 1: break; case 2: x=5; break } if(x===5) break; x++ } while(x<10); return x } print(f(1),f(0));

//@ 13
//= kept: a variable of another clause can be set before its declaration
switch(1 as number){ case 1: { const f=()=>y; const y=2; print(f()) } } switch(2 as number){ case 1: let z=1; case 2: z=5; const f=()=>z; z++; print(f()) }

//@ 14
const p=():LuaTuple<[number,number]>=>$tuple(1,2); const s=new Set([p()[0]]); print(s.has(1)); switch(p()[0]){ case 1: print("one") } if(p()[1]===2) print("two"); print(!p(), p()&&1); print(`${p()[0]}`+p()[1]);

//@ 15
switch(1 as number){ case 1: const f=(n:number):number=>n<=1?1:n*f(n-1); print(f(4)); break; case 2: const g=()=>g2(); const g2=()=>1; print(g()) } switch(2 as number){ case 1: break; case 2: const g=()=>g2(); const g2=()=>1; print(g()) }

//@ 16
//= fixed: a function is written before the first statement that may call it
switch(2 as number){ case 1: function g(){return 5} case 2: print(g()) }

//@ 17
const f=(x?:number)=>{ switch(x){ case undefined: return "u"; case 0: return "z"; case -1: return "m"; case 1+1: return "two"; default: return "d"} }; print(f(),f(0),f(-1),f(2),f(9));

//@ 18
switch(1 as number){} switch(print("ev") as unknown){ default: } switch(3 as number){ default: print("only") } switch(3 as number){ case 1: case 2: } print("end");

//@ 19
function f(n:number){ switch(n){ case 1: for(const x of [1,2]){ if(x===1) continue; print(x) } break; default: print("d") } } f(1); f(2);

//@ 20
//= fixed: `continue` in a `switch` continues the loop
for(const x of [1,2,3]){ switch(x){ case 2: continue } print(x) }

//@ 21
//= fixed: `default` before other cases
const f=(x:string)=>{ switch(x){ default: return 0; case "a": return 1; case "b": return 2 } }; print(f("a"),f("b"),f("c"));

//@ null-ish switch
//= own: `undefined` where a LuaTuple is expected is an empty one
//> nil nil
//> 1 a
type P = LuaTuple<[number, string]>; const f = (c: number): P => { switch (c) { case 1: return $tuple(1, "a"); case 2: return undefined as never; default: return undefined!; } }; print(f(2)[0], f(3)[0]); print(...f(1));

//@ in switch
function s(_: string, l: string[]) { switch (_) { case "a": return l.filter((x) => x === _).size(); default: return -1; } } print(s("a", ["a", "b"]));

//@ body switch
print([1, 2, 3].map((x) => { let s = ""; switch (x) { case 1: s = "a"; break; case 2: s = "b"; default: s += "c"; } return s; }).join());

//@ switch around inline
//= fixed: `continue` in a `switch` continues the loop
let out = ""; for (const x of [1, 2, 3]) { switch (x) { case 1: [1, 2].forEach((y) => { out += y; }); break; case 2: if ([1].some((y) => y === 1)) continue; default: out += "d"; } out += "|"; } print(out);

//@ default first break
//= fixed: `default` before other cases
const f = (x: number) => { let s = ""; switch (x) { default: s += "d"; break; case 1: s += "1"; break; case 2: s += "2"; } return s; }; print(f(0), f(1), f(2));

//@ default first fall
//= fixed: `default` before other cases
const f = (x: number) => { let s = ""; switch (x) { default: s += "d"; case 1: s += "1"; case 2: s += "2"; } return s; }; print(f(0), f(1), f(2));

//@ default middle fall
//= fixed: `default` before other cases
const f = (x: number) => { let s = ""; switch (x) { case 1: s += "1"; default: s += "d"; case 2: s += "2"; break; case 3: s += "3"; } return s; }; print(f(0), f(1), f(2), f(3));

//@ default middle empty groups
//= fixed: `default` before other cases
const f = (x: number) => { let s = ""; switch (x) { case 1: case 2: s += "a"; break; case 3: default: case 4: s += "b"; break; case 5: s += "c"; } return s; }; print(f(0), f(1), f(2), f(3), f(4), f(5));

//@ default middle return
//= fixed: `default` before other cases
const f = (x: number): string => { switch (x) { case 1: return "1"; default: return "d"; case 2: return "2"; case 3: { return "3"; } } }; print(f(0), f(1), f(2), f(3));

//@ default only empty first
//= fixed: `default` before other cases
const f = (x: number) => { let s = ""; switch (x) { default: case 1: s += "1"; } return s; }; print(f(0), f(1));

//@ default middle shared let
//= own: `default` before other cases
//> 73 573 3 4
const f = (x: number) => { let s = ""; switch (x) { case 1: let a = 5; s += a; default: a = 7; s += a; let b = 9; case 2: a = 1; b = 2; s += a + b; break; case 3: b = 4; s += b; } return s; }; print(f(0), f(1), f(2), f(3));

//@ default middle side effects in labels
//= fixed: `default` before other cases
let log = ""; const l = (n: number) => { log += n; return n; }; const f = (x: number) => { let s = ""; switch (l(x)) { case l(1): s += "1"; break; default: s += "d"; case l(2): s += "2"; break; case l(3): s += "3"; } log += "|"; return s; }; print(f(0), f(1), f(2), f(3), log);

//@ default middle labels with prereq
//= fixed: `default` before other cases
let n = 0; const f = (x: number) => { let s = ""; n = 0; switch (x) { case n++: s += "a"; default: s += "d"; case n++: s += "b"; break; case [5].map((q) => q + n)[0]: s += "c"; break; case n++: s += "e"; } return s + n; }; print(f(0), f(1), f(7), f(2), f(9));

//@ default middle operand mutated by body
//= fixed: `default` before other cases
let x = 1; const f = () => { let s = ""; switch (x) { case 1: x = 3; s += "1"; default: x = 9; s += "d"; case 3: s += "3"; break; case 9: s += "9"; } return s; }; print(f(), f(), f());

//@ default middle nested switch
//= fixed: `default` before other cases
const f = (x: number, y: number) => { let s = ""; switch (x) { default: switch (y) { default: s += "yd"; break; case 1: s += "y1"; } case 1: s += "x1"; break; case 2: switch (y) { case 1: break; default: s += "z"; case 3: s += "3"; } s += "x2"; } return s; }; print(f(0, 0), f(0, 1), f(1, 1), f(2, 0), f(2, 1), f(2, 3));

//@ default middle closures
//= fixed: `default` before other cases
const fs = new Array<() => string>(); for (const x of [0, 1, 2]) { switch (x) { default: const a = "d" + x; fs.push(() => a); case 1: const b = "b" + x; fs.push(() => b); break; case 2: const c = "c"; fs.push(() => c); } } print(fs.map((f) => f()).join());

//@ default middle function decl
//= fixed: `default` before other cases
const f = (x: number) => { switch (x) { default: function g() { return "g"; } return g(); case 1: function h() { return "h"; } return h(); } }; print(f(0), f(1));

//@ default middle single block hoist
//= fixed: `default` before other cases
const f = (x: number) => { let s = ""; switch (x) { case 1: { const q = 1; s += q; } default: { const q = 2; s += q; } case 2: { const q = 3; s += q; } } return s; }; print(f(0), f(1), f(2));

//@ default string enum
//= fixed: `default` before other cases
enum E { A, B, C } const f = (e: E) => { switch (e) { default: return "d"; case E.A: return "a"; case E.C: return "c"; } }; print(f(E.A), f(E.B), f(E.C));

//@ continue in switch for
//= fixed: `continue` in a `switch` continues the loop
let s = ""; for (let i = 0; i < 5; i++) { switch (i) { case 1: continue; case 2: s += "t"; break; case 3: if (s !== "") continue; default: s += "d"; } s += i; } print(s);

//@ continue in switch for-of while
//= fixed: `continue` in a `switch` continues the loop
let s = ""; for (const i of [0, 1, 2]) { switch (i) { case 1: continue; default: s += "d"; } s += i; } let j = 0; while (j < 4) { j++; switch (j) { case 2: continue; } s += j; } print(s);

//@ continue in nested switches
//= fixed: `continue` in a `switch` continues the loop
let s = ""; for (let i = 0; i < 4; i++) { switch (i) { case 1: switch (s) { case "0": continue; default: s += "q"; } s += "r"; break; case 2: switch (i) { case 2: break; } s += "k"; } s += i; } print(s);

//@ continue switch do while
//= fixed: `continue` in a `switch` continues the loop
let s = ""; let i = 0; do { i++; switch (i) { case 2: continue; } s += i; } while (i < 4); print(s);

//@ continue in switch with captured loop var
const fs = new Array<() => number>(); for (let i = 0; i < 4; i++) { switch (i) { case 1: i++; fs.push(() => i); continue; default: fs.push(() => i); } } print(fs.map((f) => f()).join());

//@ continue in default middle
//= fixed: `continue` in a `switch` continues the loop
let s = ""; for (let i = 0; i < 5; i++) { switch (i) { case 0: s += "z"; default: if (i === 4) continue; s += "d"; case 2: s += "2"; continue; case 3: s += "3"; } s += i; } print(s);

//@ continue in switch in inlined callback loop
//= fixed: `continue` in a `switch` continues the loop
let s = ""; [0, 1].forEach((x) => { for (const i of [0, 1, 2]) { switch (i) { case 1: continue; } s += i + x; } }); print(s);

//@ switch in callback inlined with break
let s = ""; [0, 1, 2].forEach((x) => { switch (x) { case 1: s += "one"; break; default: s += x; } s += "|"; }); print(s);

//@ switch return in callback
//= fixed: `default` before other cases
print([0, 1, 2].map((x) => { switch (x) { default: return "d"; case 1: return "one"; } }).join());

//@ switch on call with default mid
//= fixed: `default` before other cases
let c = 0; const g = () => { c++; return 2; }; switch (g()) { default: print("d"); break; case 1: print(1); break; case 2: print("two", c); }

//@ user var named case continue fallthrough
//= fixed: `continue` in a `switch` continues the loop
const _case = 5; const _continue = 6; const _fallthrough = 7; let s = ""; for (const x of [0, 1, 2, 3]) { switch (x) { case 3: s += "3"; default: s += _case + _continue; if (x === 0) continue; case 1: s += _fallthrough; } s += "|"; } print(s);

//@ user var case inside
//= fixed: `continue` in a `switch` continues the loop
let s = ""; for (const x of [0, 1, 2]) { switch (x) { default: const _case = 5; s += _case; break; case 1: const _continue = 1; s += _continue; if (x === 1) continue; case 2: const _fallthrough = 3; s += _fallthrough; } s += "|"; } print(s);

//@ default first NaN etc
//= fixed: `default` before other cases
const f = (x: unknown) => { switch (x) { default: return "d"; case undefined: return "u"; case false: return "f"; case "": return "e"; case 0: return "0"; } }; print(f(undefined), f(false), f(""), f(0), f(1));

//@ default many
//= fixed: `default` before other cases
const f = (x: string) => { let s = ""; switch (x) { case "a": s += "a"; case "b": s += "b"; default: s += "d"; case "c": s += "c"; case "e": s += "e"; break; case "g": s += "g"; } return s; }; print(["a", "b", "z", "c", "e", "g"].map((x) => f(x)).join());

//@ cb switch loop
//= fixed: `continue` in a `switch` continues the loop
const list = [1, 2, 3, 4];
for (let i = 0; i < 3; i++) {
	switch (i) {
		case 0: {
			list.forEach((x) => {
				if (x > 2) print("big", x);
			});
			continue;
		}
		case 1:
			list.forEach((x) => x > 3 && print("four", x));
			break;
		default:
			print(list.map((x) => x * i).join(","));
	}
	print("after", i);
}

//@ underscore param switch
function f(_: number, list: number[]) {
	switch (_) {
		case 1:
			return list.map((x) => x + _).join(",");
		case 2: {
			const _ = "inner";
			list.forEach((x) => print(_, x));
			return _;
		}
	}
	return "none";
}
print(f(1, [1, 2]), f(2, [3]), f(3, []));

//@ k v i names
const _k = "K",
	_v = "V",
	_i = "I",
	_length = "L",
	_value = "VAL",
	_condition = "C",
	_exp = "E";
const list = [1, 2, 3];
for (let i = 0; i < list.size(); i++) {
	if (i === 1) continue;
	print(list.map((x, i) => x + i).join(","), _k, _v, _i, _length, _value, _condition, _exp);
	print(
		list.filter((x) => x !== i).join(","),
		list.findIndex((x) => x === 2),
		list.some((x) => x > 2),
		_k,
		_v,
		_i,
	);
	switch ((list[i] ?? 0) + 0) {
		case 1:
			print("one", _exp);
			break;
		case 3:
			print("three", _condition);
	}
}

//@ switch true folds
const list = [1, 2];
const map = new Map<string, number>();
function kind() {
	switch (true) {
		case map.size() > 0:
			return "map";
		case list.indexOf(5) !== -1:
			return "five";
		case !(list.size() === 2):
			return "not two";
		default:
			return "two";
	}
}
print(kind());
list.push(5);
print(kind());
map.set("a", 1);
print(kind());

//@ switch indexof
//= fixed: `continue` in a `switch` continues the loop
const list = ["a", "b"];
for (const x of ["a", "b", "c"]) {
	switch (list.indexOf(x)) {
		case -1:
			print("missing");
			continue;
		case 0:
			print("first");
			break;
		default:
			print("later");
	}
	print("found", x);
}

//@ switch size
const map = new Map<string, number>();
for (const x of ["a", "b", "c"]) {
	switch (map.size()) {
		case 0:
			print("empty");
			break;
		case 1:
			print("one");
			break;
		default:
			print("many");
	}
	map.set(x, 1);
}

//@ class method switch
//= allowed: `push` and `unshift` take spreads anywhere
class Q {
	items: number[] = [];
	private n = 0;
	max = 3;
	add(...xs: number[]) {
		for (const x of xs) {
			switch (this.items.size()) {
				case 3:
					this.items.shift();
				default:
					this.items.push(x);
			}
		}
		this.n += xs.size();
		return this;
	}
	merge(o: Q) {
		this.items.push(...o.items);
		o.items.forEach((x) => this.items.push(x));
		return this.items.join(",") + this.n;
	}
}
const q = new Q().add(1, 2, 3, 4, 5);
print(q.items.join(","), q.merge(new Q().add(9)));

//@ forEach push self switch
//= fixed: a callback that adds to the list only sees the values that were there at the start
const list = [1, 2, 3];
list.forEach((x) => {
	switch (x) {
		case 1:
			list.push(10);
			break;
		case 2:
			if (list.size() < 50) list.unshift(20);
	}
});
print(list.join(","));

//@ capture in switch in loop
//= fixed: `continue` in a `switch` continues the loop
const fns: Array<() => number> = [];
for (let i = 0, j = 10; i < 5; i++, j--) {
	switch (i) {
		case 1:
			continue;
		case 2: {
			const i = 99;
			fns.push(() => i + j);
			break;
		}
		default:
			fns.push(() => i * 100 + j);
	}
	fns.push(() => j);
}
print(fns.map((f) => f()).join(","));

//@ if chain in callback
const out = [1, 2, 3, 4].map((x) => {
	switch (x) {
		case 1:
			return "a";
		case 2:
		case 3:
			return "b";
		default:
			return "c";
	}
});
print(out.join(""));

//@ if chain no return cb
const r: string[] = [];
[1, 2, 3].forEach((x) => {
	switch (x) {
		case 1:
			r.push("a");
			break;
		case 2:
			r.push("b");
			break;
		default:
			r.push("c");
	}
});
print(r.join(""));

//@ tuple in switch
function pair(n: number): LuaTuple<[number, string]> {
	switch (n) {
		case 1:
			return $tuple(1, "a");
		case 2: {
			const list = [1, 2].map((x) => x * n);
			return $tuple(list.size(), list.join("-"));
		}
	}
	return $tuple(0, "none");
}
for (let i = 0; i < 4; i++) {
	const [a, b] = pair(i);
	if (a === 0) continue;
	print(a, b);
	const [, c] = pair(i);
	print(c);
}

//@ array like
//= fixed: the first item of an ArrayLike and of `in` is number 0
function total(l: ArrayLike<number>, n: number) {
	let s = 0;
	for (let i = 0; i < n; i++) {
		if (l[i] === 2) continue;
		s += l[i]!;
	}
	switch (l[0]) {
		case 1:
			s += 1000;
			break;
		default:
			s += 1;
	}
	return s;
}
print(total([1, 2, 3], 3), total([2, 2], 2));

//@ loop var type in switch
//= fixed: names that Luau reserves or can't have are renamed
for (const [type, value] of new Map([["n", 1]])) {
	switch (type) {
		case "n":
			print(typeIs(value, "number"), value);
			break;
		case "s":
			print("s");
	}
}

//@ hoisted in case
//= fixed: a function is written before the first statement that may call it
function run(k: string, list: number[]) {
	switch (k) {
		case "sum":
			return list.map((x) => add(x)).join(",");
		case "never":
			function add(n: number) {
				return n + list.size();
			}
			return "never";
		default:
			return `${add(0)}`;
	}
}
print(run("sum", [1, 2]), run("never", []), run("x", [1]));

//@ switch in do while
//= fixed: `continue` in a `switch` continues the loop
let n = 0;
const log: number[] = [];
do {
	switch (n) {
		case 1:
			n += 2;
			continue;
		case 4:
			log.push(-4);
			break;
		default:
			log.push(n);
	}
	n++;
} while (n < 6 && log.push(n) < 20);
print(log.join(","), n);

//@ fallthrough mix
//= fixed: `continue` in a `switch` continues the loop
function f(x: number) {
	const out: string[] = [];
	for (let i = 0; i < 2; i++) {
		switch (x) {
			case 0:
				out.push("0");
			case 1:
				out.push("1");
				if (i === 0) continue;
				break;
			default:
				out.push("d");
			case 5:
				out.push("5");
				[1].forEach((y) => out.push(`${y + i}`));
		}
		out.push("e");
	}
	return out.join("");
}
print(f(0), f(1), f(2), f(5));

//@ switch hoist across loop
//= fixed: `continue` in a `switch` continues the loop
for (let i = 0; i < 4; i++) {
	switch (i) {
		case 0:
			print(tag("zero"));
			continue;
		case 1:
			function tag(s: string) {
				return `${s}:${i}`;
			}
			print(tag("one"));
			break;
		default:
			if (i === 3) break;
			print(tag("more"));
	}
	print("end", i);
}

//@ inventory game
//= refused noGetterSetter
type Item = { id: string; count: number; tags: string[] };
class Inventory {
	private items = new Map<string, Item>();
	private order: string[] = [];
	readonly limit: number;
	onChange?: (id: string) => void;
	constructor(limit = 3, ...start: Item[]) {
		this.limit = limit;
		start.forEach((item) => this.add(item.id, item.count) || log.push(`full ${item.id}`));
	}
	add(id: string, count = 1): boolean {
		const old = this.items.get(id);
		if (old) {
			old.count += count;
			this.onChange?.(id);
			return true;
		}
		if (!(this.order.size() < this.limit)) return false;
		this.items.set(id, { id, count, tags: [] });
		this.order.push(id);
		this.onChange && this.onChange(id);
		return true;
	}
	remove(id: string, count = 1) {
		const item = this.items.get(id);
		if (!item) return "missing";
		switch (true) {
			case item.count > count:
				item.count -= count;
				break;
			case item.count === count:
				this.items.delete(id);
				this.order.remove(this.order.indexOf(id));
				break;
			default:
				return "too few";
		}
		this.onChange?.(id);
		return "ok";
	}
	list() {
		return this.order.map((id) => `${id}x${this.items.get(id)!.count}`).join(" ");
	}
	get empty() { return false; }
}
const log: string[] = [];
print("unsupported getter");

//@ inventory game2
type Item = { id: string; count: number; tags: string[] };
const log: string[] = [];
class Inventory {
	private items = new Map<string, Item>();
	private order: string[] = [];
	readonly limit: number;
	onChange?: (id: string) => void;
	constructor(limit = 3, ...start: Item[]) {
		this.limit = limit;
		start.forEach((item) => this.add(item.id, item.count) || log.push(`full ${item.id}`));
	}
	add(id: string, count = 1): boolean {
		const old = this.items.get(id);
		if (old) {
			old.count += count;
			this.onChange?.(id);
			return true;
		}
		if (!(this.order.size() < this.limit)) return false;
		this.items.set(id, { id, count, tags: [] });
		this.order.push(id);
		this.onChange && this.onChange(id);
		return true;
	}
	remove(id: string, count = 1) {
		const item = this.items.get(id);
		if (!item) return "missing";
		switch (true) {
			case item.count > count:
				item.count -= count;
				break;
			case item.count === count:
				this.items.delete(id);
				this.order.remove(this.order.indexOf(id));
				break;
			default:
				return "too few";
		}
		this.onChange?.(id);
		return "ok";
	}
	list() {
		return this.order.map((id) => `${id}x${this.items.get(id)!.count}`).join(" ");
	}
	isEmpty() {
		return !(this.items.size() > 0);
	}
}
const inv = new Inventory(2, { id: "a", count: 1, tags: [] }, { id: "b", count: 2, tags: [] }, { id: "c", count: 3, tags: [] });
inv.onChange = (id) => log.push(id);
print(inv.list(), inv.remove("a"), inv.remove("b", 5), inv.remove("b"), inv.remove("z"), inv.list(), inv.isEmpty());
inv.add("d", 4) && inv.add("d");
print(inv.list(), log.join(","));

//@ state machine
//= fixed: a function is written before the first statement that may call it
type State = "idle" | "run" | "stop";
let state: State = "idle";
const trace: string[] = [];
function step(input: number): State {
	const from = state;
	switch (state) {
		case "idle":
			if (input > 0) state = enter("run");
			break;
		case "run": {
			if (input === 0) {
				state = enter("idle");
				break;
			}
			trace.push(`run${input}`);
			break;
		}
		case "stop":
			return state;
	}
	from !== state && trace.push(`${from}>${state}`);
	return state;
	function enter(next2: State) {
		trace.push(`enter ${next2}`);
		return next2;
	}
}
[0, 1, 2, 0, 3].forEach((n) => step(n));
print(trace.join(" "), state);

//@ string chars
//= fixed: `continue` in a `switch` continues the loop
const s = "abc";
let out = "";
for (const c of s) {
	switch (c) {
		case "b":
			continue;
		default:
			out += c;
	}
	out += "-";
}
print(out, [...s].size(), [...s, "d"].join(""));

//@ enum switch
enum Rarity {
	Common = 1,
	Rare,
	Epic = 10,
}
const price = (r: Rarity) => {
	switch (r) {
		case Rarity.Common:
			return 5;
		case Rarity.Rare:
		case Rarity.Epic:
			return r * 10;
	}
};
const names2 = [Rarity.Common, Rarity.Rare, Rarity.Epic].map((r) => `${Rarity[r]}:${price(r)}`);
print(names2.join(" "));

//@ while true break switch
//= fixed: `continue` in a `switch` continues the loop
let n = 0;
const log: string[] = [];
while (true) {
	n++;
	switch (n) {
		case 1:
		case 2:
			log.push(`s${n}`);
			continue;
		case 5:
			log.push("five");
			break;
	}
	if (n > 6) break;
	log.push(`${n}`);
}
print(log.join(" "));

//@ switch return in loop
//= fixed: `continue` in a `switch` continues the loop
function find(rows: string[][], key: string) {
	for (let y = 0; y < rows.size(); y++) {
		for (let x = 0; x < rows[y]!.size(); x++) {
			switch (rows[y]![x]) {
				case key:
					return `${x},${y}`;
				case "skip":
					continue;
				case "stop":
					return "stopped";
			}
			seen.push(rows[y]![x]!);
		}
	}
	return "none";
}
const seen: string[] = [];
print(find([["a", "skip"], ["b", "c"]], "c"), find([["a"], ["stop", "c"]], "c"), find([], "c"), seen.join(""));

//@ var names like ours
//= fixed: `continue` in a `switch` continues the loop
let _shouldCheck = 1,
	_fallthrough = 2,
	_continue = 3,
	_matches = 4,
	_array = 5,
	_listLength = 6;
do {
	_shouldCheck++;
	if (_shouldCheck === 3) continue;
	switch (_shouldCheck) {
		case 2:
			_fallthrough++;
		case 4:
			_continue += _matches;
			if (_continue > 100) continue;
	}
	const l = [...[_array], ...[_listLength, _matches]];
	_array += l.size();
} while (++_matches < 8);
print(_shouldCheck, _fallthrough, _continue, _matches, _array, _listLength);

//@ labels with callbacks
//= fixed: a callback that adds to the list only sees the values that were there at the start
const log: string[] = [];
function kind(n: number, list: number[]) {
	switch (n) {
		case list.filter((x) => x > n).size():
			return "as many larger";
		case list.findIndex((x) => x === 7):
			log.push("at7");
			break;
		case list.reduce((a, b) => a + b, 0):
		case list.map((x) => (list.size() < 50 && list.push(0), x)).size():
			return "sum or size";
		default:
			return "none";
	}
	return "end";
}
print(kind(2, [1, 5, 6]), kind(1, [0, 7]), kind(6, [1, 2, 3]), kind(3, [1, 1, 0]), kind(9, []), log.join(","));

//@ labels with callbacks fallthrough
//= fixed: `continue` in a `switch` continues the loop
function f(n: number, list: number[]) {
	const out: string[] = [];
	for (let i = 0; i < 3; i++) {
		switch (n + i) {
			case list.filter((x) => x > i).size():
				out.push("a");
			case list.indexOf(i) + 1:
				out.push("b");
				if (i === 1) continue;
				break;
			default:
				out.push("d");
			case 2:
				out.push("2");
		}
		out.push(`${i}`);
	}
	return out.join("");
}
print(f(1, [0, 1, 2]), f(0, []), f(2, [5, 6]));

//@ optional calls as labels
//= fixed: `continue` in a `switch` continues the loop
type O = { size?: () => number; l?: number[] };
const o: O = { size: () => 2, l: [1, 2] },
	e: O = {};
for (const it of [o, e]) {
	switch (it.size?.()) {
		case it.l?.size():
			print("equal");
			break;
		case undefined:
			print("none");
	}
	switch (it.l?.indexOf(2)) {
		case 1:
			print("second");
			continue;
		case undefined:
			print("no list");
	}
	print("next");
}

//@ cond switch elseif
function kind(value: number | undefined, name?: string) {
	switch (value ?? -1) {
		case 0: if (!name) return "zero"; return `zero ${name}`;
		case 1: { const text = name ?? "one"; if (text && value) return text; break; }
		case -1: return name || "nothing";
		default: if (value! > 5 && !name) return "big";
	}
	return "end";
}
print(kind(0), kind(0, "a"), kind(1), kind(1, ""), kind(undefined), kind(undefined, ""), kind(9), kind(9, "x"), kind(3));

//@ chain switch
interface Shape { kind?: string; size?: { w: number } }
const area = (s?: Shape) => { switch (s?.kind) { case "sq": return (s!.size?.w ?? 0) ** 2; case undefined: return -1; case "l": { const w = s?.size?.w; if (!w) break; return w; } } return -2; };
print(area(), area({}), area({ kind: "sq" }), area({ kind: "sq", size: { w: 3 } }), area({ kind: "l" }), area({ kind: "l", size: { w: 4 } }), area({ kind: "?" }));

//@ direct switch
function pick(kind: number) { switch (kind) { case 0: const a = [1, 2].map((n) => n + 1); return a.join(); case 1: { const a = [3].filter((n) => n > 5); return `${a.size()}`; } default: const b = [...[kind], ...[kind]]; return b.join(); } }
print(pick(0), pick(1), pick(7));

//@ rest loop and switch
function each(mode: string, ...args: string[]) { switch (mode) { case "join": return cat(...args); case "count": return `${args.size()}`; default: for (const a of args) { if (a === "b") continue; if (a === "d") return cat(...args) + a; } return "none"; } }
function cat(...a: string[]) { return a.join(""); }
print(each("join", "x", "y"), each("count", "x"), each("", "a", "b", "d"), each("", "b"));

//@ renamed switch hoist
//= allowed: names that Luau reserves or can't have are renamed
print(go(2)); function go(end: number) { switch (end) { case 1: const local = 1; return local; case 2: { const local = twice(end); return local; } } return 0; function twice(nil: number) { return nil * 2; } }

//@ empty case
function k(x: string) { let r = ""; switch (x) { case "none": break; default: r += "d"; } switch (x) { case "a": r += "a"; break; case "b": break; case "c": r += "c"; } return r; } print(k("none"), k("a"), k("b"), k("c"));

//@ switch true conditions
function sz(n?: number, s = "") { switch (true) { case n === undefined: return "none"; case !!n && s !== "": return `${n}${s}`; case !n || !s: return "empty"; default: return "?"; } } print(sz(), sz(1, "a"), sz(0, "b"), sz(2));

//@ odd switch hoist
//= allowed: names that Luau reserves or can't have are renamed
print(wähle(1), wähle(2)); function wähle(ä: number) { switch (ä) { case 1: return hilf(ä); case 2: { const hilf = 5; return hilf; } default: return 0; } function hilf(ü: number) { return ü + 1; } }

//@ all state machine
//= fixed: `continue` in a `switch` continues the loop
type State = "idle" | "run" | "jump" | "dead"; const trail: string[] = []; let state: State = "idle"; let hp = 3; const events = ["go", "up", "hit", "down", "hit", "x", "hit", "go"];
for (const ev of events) { const before: State = state as State; switch (state as State) { case "idle": if (ev === "go") state = "run"; break; case "run": if (ev === "up") { state = "jump"; continue; } if (ev === "hit" && !damage()) break; break; case "jump": if (ev === "down") state = "run"; else if (ev === "hit") { damage(); trail.push("air"); } break; default: trail.push("!"); continue; } if (before !== state) trail.push(`${before}>${state}`); } function damage() { hp--; if (hp <= 0) state = "dead"; return hp > 0; } print(trail.join(), state, hp);

//@ all enum flags
enum Team { Red, Blue = 5, Green } enum Mode { A = "a", B = "b" } const label = (t: Team, m?: Mode) => { switch (t) { case Team.Red: case Team.Blue: return `${Team[t]}${m ?? ""}`; default: return m === Mode.B ? "gb" : Team[t].lower(); } }; print(label(Team.Red), label(Team.Blue, Mode.A), label(Team.Green), label(Team.Green, Mode.B), Team.Green, Team["Blue"]);

//@ switch and loops
const fs: (() => number)[] = []; for (const i of [1, 2]) { const f = (): number => i; fs.push(f); switch (i) { case 1: const q = () => i * 2; print(q()); break; case 2: const w = (n: number): number => n === 0 ? i : w(n - 1); print(w(2)); } } for (const f of fs) print(f());

//@ switch later clause
//= fixed: a function is written before the first statement that may call it
function f(n: number) { switch (n) { case 1: q(); break; case 2: function q() { print("q") } } }
f(1); f(2);

//@ switch earlier clause
//= fixed: a function is written before the first statement that may call it
function f(n: number) { switch (n) { case 1: function q() { print("q") } break; case 2: q(); break; default: q(); } }
f(1); f(2); f(3);

//@ switch captures clause vars
//= fixed: a function is written before the first statement that may call it
function f(n: number) { switch (n) { case 1: const k = 3; q(); break; case 2: function q() { print("q", k === undefined ? "none" : k) } function z() { print("z") } z(); break; case 3: q(); } }
f(1); f(2);

//@ switch chain across
//= fixed: a function is written before the first statement that may call it
function f(n: number) { switch (n) { case 1: a(); break; case 2: function b() { c("b") } break; case 3: function a() { b(); } function c(s: string) { print("c" + s) } c("own"); } }
f(1); f(2); f(3);

//@ switch cycle and async
//= fixed: a function is written before the first statement that may call it
function f(n: number) { switch (n) { case 1: print(a(3)); break; case 2: function b(x: number): number { return a(x - 1) } break; case 3: function a(x: number): number { return x <= 0 ? 0 : b(x) + 1 } } }
f(1); f(2); f(3);

//@ switch label
//= fixed: a function is written before the first statement that may call it
function f(n: number) { switch (n) { case l(1): print("one"); break; case 2: print("two"); function l(x: number) { return x } } }
f(1); f(2);

//@ switch middle default
//= fixed: `default` before other cases
function f(n: number) { switch (n) { case 1: q("1"); default: q("d"); case 2: q("2"); break; case 3: function q(s: string) { print(s) } } }
f(1); f(2); f(3); f(4);

//@ switch in loop with continue
//= fixed: `continue` in a `switch` continues the loop
for (const i of [1, 2, 3]) { switch (i) { case 1: show(); continue; case 2: function show() { print("i", i) } show(); break; default: } print("after", i); }

//@ switch class and enum captured
//= fixed: a function is written before the first statement that may call it
function f(n: number) { switch (n) { case 1: class A { v = 1; get2() { return mk() } } print(new A().get2()); break; case 2: function mk() { return 5 } print(mk()); } }
f(1); f(2);

//@ var let shadow in switch block
//= fixed: a function is written before the first statement that may call it
function f(n: number) { switch (n) { case 1: { g(); break; function g() { print("inner") } } case 2: g(); function g() { print("outer") } } }
f(1); f(2);

//@ var in switch clause
const n = [4][0]; for (let i = 0; i < n; i++) { switch (i) { case 1: { const i = 50; print(i); continue; } case 2: const k = i; print("k", k); break; default: print("d") } }

//@ basic
function f(s: string) { switch (s) { case "a": print(1); break; case "b": case "c": print(2); break; default: print(3); } } f("a"); f("b"); f("c"); f("d");

//@ enum
enum Dir { Up, Down, Left } function f(d: Dir) { switch (d) { case Dir.Up: return "up"; case Dir.Down: return "down"; default: return "?"; } } print(f(Dir.Up), f(Dir.Down), f(Dir.Left));

//@ enum no default
enum Dir { Up, Down, Left } function f(d: Dir): string { switch (d) { case Dir.Up: return "up"; case Dir.Down: return "down"; case Dir.Left: return "l"; } } print(f(Dir.Up), f(Dir.Down), f(Dir.Left));

//@ nested break in if
function f(s: number, c: boolean) { switch (s) { case 1: if (c) break; print(2); break; case 2: print("two"); } } f(1, true); f(1, false); f(2, true);

//@ tail if break
function f(s: number, c: boolean) { switch (s) { case 1: if (c) { print("c"); break; } else { print("n"); break; } case 2: print("two"); } } f(1, true); f(1, false); f(2, true);

//@ tail if last
function f(s: number, c: boolean) { switch (s) { case 1: print("one"); break; default: if (c) { print("c"); break; } } } f(1, true); f(3, false); f(2, true);

//@ fallthrough
function f(s: number) { switch (s) { case 1: print("one"); case 2: print("two"); break; case 3: print("three"); } } f(1); f(2); f(3);

//@ middle default
//= fixed: `default` before other cases
function f(s: number) { switch (s) { case 1: print("one"); break; default: print("d"); break; case 2: print("two"); break; } } f(1); f(2); f(3);

//@ middle default shares
//= fixed: `default` before other cases
function f(s: number) { switch (s) { case 1: print("one"); break; case 5: default: print("d"); break; case 2: print("two"); break; } } f(1); f(2); f(3); f(5);

//@ last default shares
//= fixed: `default` before other cases
function f(s: number) { switch (s) { case 1: print("one"); break; default: case 2: print("two"); break; } } f(1); f(2); f(3); f(5);

//@ labels with calls
const log: string[] = []; const t = (n: number) => { log.push(`t${n}`); return n };
function f(s: number) { switch (s) { case t(1): print("one"); break; case t(2): print("two"); break; default: print("d") } } f(1); f(2); f(3); print(log.join(","));

//@ labels with prereqs
let k = 0; function f(s: number) { k = 0; switch (s) { case k++: print("one"); break; case k++: print("two", k); break; case ++k: print("x", k); break; default: print("d", k) } } f(0); f(1); f(3); f(9);

//@ grouped with prereq second
let k = 0; function f(s: number) { k = 0; switch (s) { case 5: case k++: print("one"); break; default: print("d", k) } } f(0); f(5); f(3);

//@ switch true
function f(n: number) { switch (true) { case n > 10: print("big"); break; case n > 5: print("mid"); break; default: print("small"); } } f(20); f(7); f(1);

//@ switch true and-or
function f(n: number, s?: string) { switch (true) { case n > 10 && s !== undefined: print("big"); break; case (s ?? "z") === "z": print("z"); break; default: print("small"); } } f(20, "a"); f(7); f(1, "z"); f(1, "q");

//@ mutates operand
let s = 1; switch (s) { case 1: s = 2; print("a"); break; case 2: print("b"); break; } print(s);

//@ continue
//= fixed: `continue` in a `switch` continues the loop
for (const x of [1, 2, 3, 4]) { switch (x) { case 1: print("c"); continue; case 2: break; case 3: { if (x === 3) continue; break; } default: print("def"); } print("after", x); }

//@ continue tail
//= fixed: `continue` in a `switch` continues the loop
for (const x of [1, 2, 3, 4]) { switch (x) { case 1: print("c"); continue; case 2: print("t"); break; default: print("def"); break; } print("after", x); }

//@ for with continue
//= fixed: `continue` in a `switch` continues the loop
const n = [5][0]; for (let i = 0; i < n; i++) { switch (i) { case 1: continue; case 2: print("two"); break; } print(i); }

//@ return in loop
function f(xs: number[]) { for (const x of xs) { switch (x) { case 1: return "one"; case 2: break; } } return "none"; } print(f([2, 1]), f([2]));

//@ inner loop break
function f(x: number) { switch (x) { case 1: for (const i of [1, 2]) { if (i === 2) break; print(i); } break; case 2: while (true) { break; } print("w"); break; } } f(1); f(2);

//@ nested switch
function f(x: number, y: number) { switch (x) { case 1: switch (y) { case 1: print("11"); break; default: print("1?"); break; } break; case 2: switch (y) { case 1: print("21"); case 2: print("22"); } break; default: print("?"); } } f(1, 1); f(1, 2); f(2, 1); f(2, 2); f(3, 3);

//@ shared variable
function f(x: number) { const r: string[] = []; switch (x) { case 1: let v = 5; r.push(`${v}`); break; case 2: v = 7; r.push(`${v}`); break; } return r.join(","); } print(f(1));

//@ shared closure
//= fixed: a function is written before the first statement that may call it
function f(x: number) { switch (x) { case 1: const v = 5; const g = () => v; return g(); case 2: function h() { return 8; } return h(); case 3: return h() + 1; } return 0 } print(f(1), f(2), f(3));

//@ only default
function g() { print("ev"); return 1 } switch (g()) { default: print("d"); }

//@ empty
function g() { print("ev"); return 1 } switch (g()) { } switch (g()) { case 1: break; } switch (g()) { case 1: case 2: } switch (g()) { case 1: break; default: }

//@ default break only
function f(x: number) { switch (x) { case 1: print("a"); break; default: break; } } f(1); f(2);

//@ expression operand
const o = { a: { b: "x" } }; switch (o.a.b) { case "x": o.a.b = "y"; print("x"); break; case "y": print("y"); break; } print(o.a.b);

//@ scopes
function f(x: number) { const v = "outer"; switch (x) { case 1: { const v = "in"; print(v); break; } case 2: { print(v); return; } default: { const v = 3; print(v); } } print(v) } f(1); f(2); f(3);

//@ literal types and strings
function f(x: string | number | boolean | undefined) { switch (x) { case "a": return 1; case 2: return 2; case true: return 3; case undefined: return 4; case -1: return 5; default: return 6 } } print(f("a"), f(2), f(true), f(undefined), f(-1), f(false));

//@ roblox enum like
declare const E: { A: { X: number, Y: number } }; const E2 = { A: { X: 1, Y: 2 } }; function f(x: number) { switch (x) { case E2.A.X: return "x"; case E2.A.Y: return "y" } } print(f(1), f(2), f(3));

//@ const labels
const A = 1, B = 2; let v = 2; switch (v) { case A: v = 9; print("A"); break; case B: v = 1; print("B"); break; } print(v);

//@ do while
//= fixed: `continue` in a `switch` continues the loop
let i = 0; do { switch (i) { case 1: continue; case 2: print("two"); break; } print(i); } while (++i < 4);

//@ dead after break
function f(x: number) { switch (x) { case 1: print("a"); break; function dead() { } case 2: print("b"); return dead; } } f(1); f(2);

//@ comment
function f(x: number) { switch (x) {
	// about one
	case 1:
		print("a"); // trailing
		// before break
		break;
	// about two
	case 2: {
		print("b");
		// end
	}
	// last
} } f(1);

//@ class in clause
function f(x: number) { switch (x) { case 1: class C { v = 1 } return new C().v; case 2: enum Q { Z = 4 } return Q.Z; } } print(f(1), f(2));

//@ true mixes
function f(n: number, o?: { b: boolean }) { switch (true) { case n > 10: case n === 5 || n === 6: print("a"); break; case o?.b: print("b"); break; case o !== undefined && o.b === false: print("nb"); break; } } f(20); f(5); f(6); f(1); f(1, { b: true }); f(1, { b: false });

//@ true group and
function f(n: number, m: number) { switch (true) { case n > 1 && m > 1: print("both"); break; case n > 1 || m > 1: print("one"); break; case !(n > 0): print("neg"); break; default: print("none"); } } f(2, 2); f(2, 0); f(0, 0); f(1, 1);

//@ switch false
function f(n: number) { switch (false) { case n > 1: print("small"); break; default: print("big"); } } f(1); f(2);

//@ true any
function f(n: unknown) { switch (true as unknown) { case n: print("yes"); break; default: print("no"); } } f(1); f(true); f("a");

//@ fallthrough with call labels
const t = (n: number) => { print("t", n); return n }; function f(s: number) { switch (s) { case t(1): print("one"); case t(2): print("two"); break; case t(3): print("three"); case t(4): print("four"); } } f(1); f(2); f(3); f(4);

//@ labels with functions
//= fixed: a function is written before the first statement that may call it
function f(s: string) { switch (s) { case pre("a"): return 1; case pre("b"): return 2; default: return 3 } function pre(x: string) { return "p" + x } } print(f("pa"), f("pb"), f("a"));

//@ string switch in arrow with early fns
//= fixed: a function is written before the first statement that may call it
const act = (s: string) => { switch (s) { case "a": return doA(); case "b": { return doB(); } } return none(); function doA() { return "A" } function doB() { return "B" } function none() { return "-" } }; print(act("a"), act("b"), act("c"));

//@ continue in a switch in a try that returns
//= fixed: `continue` in a `switch` continues the loop
function f(list: number[]) { for (const x of list) { try { switch (x) { case 1: continue; case 2: break; default: throw x; } return `r${x}`; } catch (e) { return `c${e}`; } } return "end"; }
print(f([1, 2]), f([1, 1]), f([1, 3]), f([]));

//@ break and continue of a switch in a try with finally
//= fixed: `continue` in a `switch` continues the loop
const log: string[] = []; for (let i = 0; i < 5; i++) { try { switch (i % 4) { case 0: continue; case 1: break; case 2: log.push("two"); default: if (i === 3) throw i; } log.push(`t${i}`); } catch (e) { log.push(`c${e}`); } finally { log.push(`f${i}`); } log.push(`e${i}`); }
print(log.join());

//@ operand of a switch that a label changes
let m = 1; const next2 = (x: number) => { m = x; return m; };
switch (1 + m) { case next2(9): print("nine"); break; case 2: print("two"); break; default: print("other"); }
switch (2 * m - 1) { case next2(1) + 16: print("seventeen"); break; default: print("lost"); }
