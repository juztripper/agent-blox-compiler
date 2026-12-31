//@ 1
//= fixed: a loop that is left early closes the generator, and `finally` runs
function* g(){ try { yield 1; yield 2 } finally { print("cleanup") } } for(const x of g()){ print(x); break }

//@ 2
function* a(){ yield 1; return "ra" } function* b(){ const r = yield* a(); print("r",r); yield 2 } for(const x of b()) print(x);

//@ 3
//= own: `yield*` takes what a loop takes
//> 1
//> 2
//> 3
//> 5
//> 4
function* g(){ yield* [1,2,3]; yield* new Set([4,5]) } for(const x of g()) print(x);

//@ 4
function* g(n:number):Generator<number>{ if(n>0){ yield n; yield* g(n-1) } } print([...g(3)].size()); const [p,q]=g(5); print(p,q);

//@ 5
class T { *items(){ yield this.v } constructor(private v:number){} } for(const x of new T(4).items()) print(x);

//@ 6
function* g(){ yield undefined; yield 1 } let c=0; for(const x of g()) { c++; print(x) } print(c);

//@ 7
function* g(){ yield 1; throw "bad" } try { for(const x of g()) print(x) } catch(e) { print("caught") }

//@ 8
//= refused noSymbol, noUnsupportedIteration
class R implements Iterable<number> { constructor(private n:number){} *[Symbol.iterator](){ for(let i=0;i<this.n;i++) yield i } } for(const x of new R(3)) print(x);

//@ 9
//= fixed: a loop that is left early closes the generator, and `finally` runs
function* g(){ yield 1; yield 2 } const it=g(); for(const x of it){ print(x); break } for(const x of it) print("again",x);

//@ 10
//= fixed: a generator can have rest parameters
function* g(a: number, ...r: number[]){ yield a; for(const x of r) yield x } for(const x of g(1,2,3)) print(x);

//@ 11
//= fixed: parameters of a generator are read at the call
let n=0; function* g(a = n++){ yield a } const i1=g(); print(n); const i2=g(); print(n);

//@ 12
function* g(): Generator<number, void, string>{ const r = [yield 1, yield 2]; print(r[0], r[1]) } const it=g(); it.next(); it.next("a"); it.next("b");

//@ 13
function* g(): Generator<number, string, string>{ const x = yield 1; print("got",x); const y = yield 2; print("got",y); return "end" } const it=g(); print(it.next().value, it.next("a").value, it.next("b").value, it.next().value, it.next().done);

//@ 14
const o = { *m(x:number){ yield x; yield x+1 } }; for(const v of o.m(3)) print(v);

//@ 15
function* e(){ } function* g(){ const t = yield* e(); print(t); } for(const x of g()) print(x);

//@ 16
function* g(){ for(let i=0;i<3;i++){ const f=()=>i; yield f } } for(const f of g()) print(f());

//@ 17
//= fixed: `yield*` takes what a loop takes
function* g(s:string){ yield* s } for(const c of g("abc")) print(c);

//@ 18
//= fixed: `yield*` takes what a loop takes
function* g(){ yield* new Map([["a",1]]) } for(const [k,v] of g()) print(k,v);

//@ 19
//= fixed: a thrown value arrives as it was, without a position for each time that it passes on
function* g(){ yield 1; throw "x" } try { for(const _ of g()){} } catch(e){ print(e) }

//@ 20
//= kept: an awaited value that is there arrives at once in Luau
const f=function*(){ yield 1 }; for(const x of f()) print(x); const g=async function(){ return 1 }; g().then(v=>print(v)); (()=>print("iife"))(); (function(){print("iife2")})(); (async()=>{print("iife3")})();

//@ 21
function* g():Generator<number,void,number>{ const a=(yield 1)+(yield 2); print(a); const f=(x:number,y:number)=>x-y; print(f(yield 3,yield 4)); const o:number[]=[0]; o[yield 5]=yield 6; print(o[0]); const c=(yield 7)>0&&(yield 8)>0; print(c); if((yield 9)>0) print("t") } const it=g(); let r=it.next(); let n=10; while(!r.done){ r=it.next(r.value===5?0:n++) }

//@ 22
//= kept: an awaited value that is there arrives at once in Luau
class A{ async m(){return 1} static async s(){return 2} *g(){yield 3} static *h(){yield 4} } class B extends A{ async m(){ return (await super.m())+1 } *g(){ yield* super.g(); yield 9 } } new B().m().then(v=>print(v)); A.s().then(v=>print(v)); for(const x of new B().g()) print(x); for(const x of A.h()) print(x);

//@ 23
class Node2{ next?:Node2; constructor(public v:number){} } class LL{ head?:Node2; push(v:number){ const n=new Node2(v); if(!this.head){ this.head=n; return this } let c=this.head; while(c.next) c=c.next; c.next=n; return this } *iter(){ let c=this.head; while(c){ yield c.v; c=c.next } } rev(){ let p:Node2|undefined, c=this.head; while(c){ [c.next,p,c]=[p,c,c.next]; } this.head=p; return this } } const l=new LL().push(1).push(2).push(3); print([...l.iter()].join("")); print([...l.rev().iter()].join(""));

//@ 24
//= fixed: parameters of a generator are read at the call
function* g(a:{n:number}, {n}=a){ yield n } const o={n:1}; const it=g(o); o.n=2; print(it.next().value);

//@ catch error inside generator re-entered
function* g() { while (true) { try { const x: number = yield 0; if (x === 1) throw { x }; } catch (error) { yield (error as { x: number }).x + 10; } } } const it = g(); it.next(); print(it.next(1).value); it.next(); print(it.next(1).value);

//@ generator fn in catch
//= fixed: a function that `try`, `catch` or `finally` returns is returned
const f = () => { try { throw 1; } catch (error) { return function* () { yield error; }; } }; for (const x of f()()) print(x);

//@ generator outer
//= fixed: a function that `try`, `catch` or `finally` returns is returned
function* f() { try { return () => 3; } catch { return undefined; } } const r = f().next(); print((r.value as () => number)());

//@ generator yields inside iter
//= fixed: `yield*` takes what a loop takes
function* g() { const l = [1, 2, 3]; let s = 0; l.forEach((x) => { s += x; }); yield s; yield* l.map((x) => x * 2); } for (const v of g()) print(v);

//@ generator uses
function* g() { for (const x of [1, 2].map((x) => x + 1)) yield x; } for (const v of g()) print(v);

//@ spread generator push
//= allowed: `push` and `unshift` take spreads anywhere
function* gen(n: number) {
	for (let i = 0; i < n; i++) {
		if (i === 1) continue;
		yield i;
	}
}
const list = [9];
list.push(...gen(4));
list.size() > 3 && list.unshift(...gen(3), ...list);
print(list.join(","), [...gen(3), 7, ...gen(2)].join(","));

//@ generator with switch
//= fixed: `continue` in a `switch` continues the loop
function* steps(list: number[]) {
	for (let i = 0; i < list.size(); i++) {
		const x = list[i]!;
		switch (x) {
			case 1:
				yield "one";
				continue;
			case 2:
				yield* ["two", "zwei"];
				break;
			case 3:
				return "end";
		}
		yield `after${x}`;
	}
}
const out: string[] = [];
for (const s of steps([1, 2, 5, 3, 4])) out.push(s);
print(out.join(","));

//@ generator callbacks
//= allowed: `push` and `unshift` take spreads anywhere
function* walk(tree: { v: number; kids?: number[] }): Generator<number> {
	yield tree.v;
	for (const kid of tree.kids ?? []) {
		if (kid < 0) continue;
		yield kid;
	}
}
const got: number[] = [];
[{ v: 1, kids: [2, -1, 3] }, { v: 4 }].forEach((t) => got.push(...walk(t)));
print(got.join(","));

//@ odd generator
//= allowed: names that Luau reserves or can't have are renamed
function* zähl(ä: number): Generator<number, unknown, unknown> { for (let ö = 0; ö < ä; ö++) { const ü = yield ö; if (ü !== undefined) return ü; } } for (const ß of zähl(3)) { if (ß === 1) break; print(ß); }

//@ gen close break switch
//= fixed: `continue` in a `switch` continues the loop
const log: string[] = []; function* gen(n: number) { try { for (let i = 0; i < n; i++) yield i; } finally { log.push("closed"); } }
for (const x of gen(5)) { switch (x) { case 0: continue; case 1: log.push("one"); break; default: log.push(`d${x}`); } if (x === 2) break; log.push(`after${x}`); } print(log.join(" "));

//@ gen return void loop
//= fixed: a loop that is left early closes the generator, and `finally` runs
const log2: string[] = []; function* g2() { try { yield 1; yield 2; yield 3; } finally { log2.push("fin"); } }
function run(stop: number) { for (const x of g2()) { if (x === stop) return; log2.push(`v${x}`); } log2.push("end"); } run(2); run(9); print(log2.join(" "));

//@ gen return value nested
//= fixed: a loop that is left early closes the generator, and `finally` runs
const log3: string[] = []; function* g3(name: string) { try { yield 1; yield 2; } finally { log3.push(name); } }
function find(a: number, b: number) { for (const x of g3("outer")) { for (const y of g3("inner")) { if (x === a && y === b) return `${x}${y}`; if (y === 2 && x === 1) break; } log3.push(`x${x}`); } return "none"; } print(find(1, 1), log3.join()); log3.clear(); print(find(2, 2), log3.join()); log3.clear(); print(find(3, 3), log3.join());

//@ gen close in try
//= own: not closed when an error leaves the loop, as docs/differences.md says
//> 1 -1 close, fin, close, fin
//> -2 caught, fin
const l4: string[] = []; function* g4() { try { yield 1; yield 2; } finally { l4.push("close"); } }
function inTry(x: number) { try { for (const v of g4()) { if (v === x) return v; if (x === 9) throw "t"; } return -1; } catch { l4.push("caught"); return -2; } finally { l4.push("fin"); } } print(inTry(1), inTry(5), l4.join()); l4.clear(); print(inTry(9), l4.join());

//@ gen close tuple
//= fixed: a generator can have rest parameters
const l5: number[] = []; function* g5(...n: number[]) { try { for (const x of n) yield x; } finally { l5.push(n.size()); } }
function first(...n: number[]): LuaTuple<[number?, number?]> { for (const x of g5(...n)) { if (x > 1) return $tuple(x, n.size()); } return $tuple(); } const [a, b] = first(1, 2, 3); print(a, b, l5.join()); const [c, d] = first(); print(c, d, l5.join());

//@ gen hoisted
//= fixed: a function is written before the first statement that may call it
print([...numbers(3)].join(), [...evens()].join()); function* numbers(n: number): Generator<number> { if (n > 0) { yield n; yield* numbers(n - 1); } } function* evens() { for (const x of numbers(4)) if (x % 2 === 0) yield double(x); function double(x: number) { return x * 2; } }

//@ gen switch inside
function* steps(kind: number) { switch (kind) { case 0: yield "a"; break; case 1: yield "b"; case 2: yield "c"; return "r"; default: { const x: unknown = yield "d"; if (x === undefined) return; yield `got ${x}`; } } yield "end"; } print([0, 1, 2, 3].map((k) => [...steps(k)].join("")).join(" ")); const it = steps(7); print(it.next().value, it.next("hi" as never).value);

//@ gen try in gen
function* risky() { for (let i = 0; i < 4; i++) { try { if (i === 1) throw "one"; if (i === 2) continue; yield i; } catch (e) { yield -1; } finally { yield 10 + i; } } } print([...risky()].join());

//@ gen try return in gen
function* early(x: number) { try { yield 1; if (x) return 5; yield 2; } finally { yield 3; } yield 4; } print([...early(0)].join(), [...early(1)].join()); const e = early(1); e.next(); e.next(); print(e.next().value, e.next().done);

//@ gen callbacks
//= fixed: `yield*` takes what a loop takes
function* mapped(list: number[]) { const doubled = list.map((x) => x * 2); for (const x of doubled.filter((y) => y > 2)) { yield x; } list.forEach((x) => (sum += x)); yield* doubled.map((x) => x + 1); yield sum; } let sum = 0; print([...mapped([1, 2, 3])].join());

//@ gen push spread
//= allowed: `push` and `unshift` take spreads anywhere
function* three() { yield 1; yield 2; yield 3; } const bag = [0]; bag.push(...three()); bag.push(9, ...three(), 8); const copy = [...bag, ...three()]; const [p, q] = three(); print(bag.join(""), copy.size(), p, q, math.max(...three()), new Set([...three()]).size());

//@ gen while condition
function* count() { let i = 0; while (true) { const cmd: string | undefined = yield i; i += cmd === "skip" ? 2 : 1; if (i > 6 || cmd === "stop") return i; } } const c2 = count(); let r = c2.next(); const vals: number[] = []; while (!r.done) { vals.push(r.value as number); r = (r.value as number) === 2 ? c2.next("skip") : c2.next(undefined); } print(vals.join(), r.value);

//@ gen rest default
//= fixed: a generator can have rest parameters
function* rd(a = 5, [b, c2]: number[] = [1, 2], ...rest: number[]) { yield a; yield b + c2; yield rest.size(); yield* rest; } print([...rd()].join(), [...rd(1, [3, 4], 7, 8)].join());

//@ gen method class
//= allowed: `push` and `unshift` take spreads anywhere
class Tree { kids: Tree[] = []; constructor(public v: number, ...kids: Tree[]) { this.kids.push(...kids); } *walk(): Generator<number> { yield this.v; for (const k of this.kids) yield* k.walk(); } first(pred: (n: number) => boolean) { for (const v of this.walk()) if (pred(v)) return v; return undefined; } } const t = new Tree(1, new Tree(2, new Tree(3)), new Tree(4)); print([...t.walk()].join(), t.first((v) => v > 2), t.first((v) => v > 9) ?? "none");

//@ gen yield in expression
function* ex(): Generator<number, void, number | undefined> { const x = (yield 1) ?? 10; const y = ((yield x + 1) || 3) + (yield 7)!; yield y; const z = (yield 8) && 5; yield z ?? -1; } const g = ex(); const o: string[] = []; const sent: Array<number | undefined> = [undefined as number | undefined, 4, 0, 2]; for (const s of [4, 0, 2, 6]) o.push(`${g.next(s).value}`); print(o.join(), sent.size() > 0);

//@ gen optional
const maybe = undefined as undefined | (() => Generator<number>); const some = function* (): Generator<number> { yield 1; }; const m = maybe?.(); const s1 = some?.(); let c = 0; if (m) for (const x of m) c += x; if (s1) for (const x of s1) c += x + 10; print(c, m?.next().done ?? "none", s1?.next().done);

//@ gen close loop continue
//= fixed: a loop that is left early closes the generator, and `finally` runs
const l6: string[] = []; function* g6() { let i = 0; try { while (true) { i++; if (i % 2) continue; yield i; } } finally { l6.push(`i${i}`); } } let n = 0; for (const x of g6()) { n += x; if (n < 7) continue; l6.push(`n${n}`); break; } print(l6.join());

//@ gen forward
//= fixed: a generator can have rest parameters
function* inner(...x: number[]) { yield x.size(); yield* x; } function* outer(...x: number[]) { yield* inner(...x); yield* inner(0, ...x); } const pass = (...x: number[]) => outer(...x); print([...pass(5, 6)].join());

//@ gen names
//= allowed: names that Luau reserves or can't have are renamed
function* table(end: number): Generator<number, unknown, unknown> { const next = yield end; let type = end; while (type > 0) { type--; yield type; } return next; } print([...table(2)].join());

//@ gen for of destructure
function* pairs2(): Generator<[string, number]> { yield ["a", 1]; yield ["b", 2]; } let s = ""; for (const [k, v] of pairs2()) { if (v === 1) { s += k; continue; } s += `${k}${v}`; } print(s, new Map([...pairs2()]).get("b"));

//@ gen iterator protocol
function* z() { yield 1; return 2; } const zi = z(); const a1 = zi.next(), a2 = zi.next(), a3 = zi.next(); print(a1.value, a1.done, a2.value, a2.done, a3.value === undefined, a3.done);

//@ gen error propagation
function* bad() { yield 1; throw "bad"; } const got: defined[] = []; try { for (const x of bad()) got.push(x); } catch (e) { got.push(tostring(e).size() > 2); } const b2 = bad(); b2.next(); pcall(() => b2.next()); got.push(b2.next().done ?? "u"); print(got.map((x) => tostring(x)).join());

//@ gen try catch loop inline
//= fixed: a loop that is left early closes the generator, and `finally` runs
const l7: string[] = []; function* g7() { try { yield "a"; yield "b"; yield "c"; } finally { l7.push("F"); } } for (const c of g7()) { try { if (c === "b") throw 1; l7.push(c); } catch { l7.push("x"); if (c === "b") break; } } print(l7.join(""));

//@ gen labels if chain return
//= fixed: `continue` in a `switch` continues the loop
const l8: string[] = []; function* g8() { try { yield 1; yield 2; yield 3; } finally { l8.push("F"); } } function pick(k: string) { for (const x of g8()) { switch (k) { case "a": return x; case "b": if (x < 2) continue; return x * 10; default: l8.push(`${x}`); } } return -1; } print(pick("a"), pick("b"), pick("c"), l8.join(""));

//@ close through outer loop
//= kept: a generator in a generator isn't closed, as docs/differences.md says
const log: string[] = []; function* inner() { try { yield 1; yield 2; } finally { log.push("inner"); } } function* outer() { for (const x of inner()) yield x; } for (const x of outer()) { log.push(`${x}`); break; } print(log.join());

//@ close through yield star
//= fixed: a loop that is left early closes the generator, and `finally` runs
const log: string[] = []; function* inner() { try { yield 1; yield 2; } finally { log.push("inner"); } } function* outer() { yield* inner(); } for (const x of outer()) { log.push(`${x}`); break; } print(log.join());

//@ all pathfind
const grid = ["..#", ".#.", "..."]; const w = 3; const at = (x: number, y: number) => grid[y]?.sub(x + 1, x + 1)[0]; function* around(x: number, y: number): Generator<[number, number]> { for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { if (at(x + dx, y + dy) !== ".") continue; yield [x + dx, y + dy]; } }
function solve() { const queue: Array<[number, number, number]> = [[0, 0, 0]]; const seen = new Set<string>(["0,0"]); while (!queue.isEmpty()) { const [x, y, d] = queue.shift()!; if (x === w - 1 && y === 2) return d; for (const [nx, ny] of around(x, y)) { const key = `${nx},${ny}`; if (seen.has(key)) continue; seen.add(key); queue.push([nx, ny, d + 1]); } } return -1; } print(solve());

//@ all generators pipeline
//= fixed: a function is written before the first statement that may call it
function* take<T>(n: number, it: Generator<T>): Generator<T> { let i = 0; for (const x of it) { if (i++ >= n) return; yield x; } } function* map<T, U>(it: Generator<T>, f: (x: T) => U): Generator<U> { for (const x of it) yield f(x); } function* nat() { let i = 0; try { while (true) yield i++; } finally { ended++; } } let ended = 0; const all = [...take(9, map(nat2(4), (x) => x * x))]; function* nat2(n: number) { for (const x of nat()) { if (x >= n) break; yield x; } } print(all.join(), ended);

//@ outer closed
//= kept: a generator in a generator isn't closed, as docs/differences.md says
const log: string[] = []; function* inner() { try { yield 1; yield 2; } finally { log.push("closed"); } } function* outer() { for (const x of inner()) yield x; } for (const x of outer()) break; print(log.size());

//@ error leaves
//= kept: not closed when an error leaves the loop, as docs/differences.md says
const log: string[] = []; function* inner() { try { yield 1; yield 2; } finally { log.push("closed"); } } try { for (const x of inner()) throw x; } catch {} print(log.size());

//@ first of
//= kept: not closed by a pattern, as docs/differences.md says
const log: string[] = []; function* inner() { try { yield 1; yield 2; } finally { log.push("closed"); } } const [first] = inner(); print(first, log.size());

//@ break
//= fixed: a loop that is left early closes the generator, and `finally` runs
function* g() { try { yield 1; yield 2; } finally { print("cleanup"); } } for (const x of g()) { print(x); break; } print("end"); for (const x of g()) print(x);

//@ return
//= own: a loop that is left early closes the generator, and `finally` runs
//> value
//> cleanup b
//> cleanup a
//> 2
function* g(n: string) { try { yield 1; yield 2; } finally { print("cleanup", n); } } function f() { for (const x of g("a")) for (const y of g("b")) { if (y === 2) return [x, y, print("value")]; } return []; } print(f().size());

//@ return in try
//= fixed: a loop that is left early closes the generator, and `finally` runs
function* g(n: string) { try { yield 1; yield 2; } finally { print("cleanup", n); } } function f(): number { for (const x of g("o")) { try { for (const y of g("i")) { return x + y; } } finally { print("fin"); } } return 0; } print(f());

//@ break in try and switch
//= fixed: a loop that is left early closes the generator, and `finally` runs
function* g(n: string) { try { yield 1; yield 2; yield 3; } finally { print("cleanup", n); } } for (const x of g("t")) { try { if (x === 2) break; print(x); } catch { } } for (const x of g("s")) { switch (x) { case 1: break; case 2: print("two"); } print(x); }

//@ closed iterator is done
//= fixed: a loop that is left early closes the generator, and `finally` runs
function* g() { yield 1; yield 2; } const it = g(); for (const x of it) { print(x); break; } print(it.next().done);

//@ nested finally order
//= fixed: a loop that is left early closes the generator, and `finally` runs
function* g() { try { try { yield 1; } finally { print("a"); } } finally { print("b"); } } for (const _x of g()) break;

//@ yield star closes
//= fixed: a loop that is left early closes the generator, and `finally` runs
function* i() { try { yield 1; yield 2; } finally { print("inner"); } } function* o() { try { yield 0; yield* i(); } finally { print("outer"); } } for (const x of o()) { print(x); if (x === 1) break; }

//@ after caught delegate error cleanup stays
//= fixed: a loop that is left early closes the generator, and `finally` runs
function* bad() { yield 1; throw "x"; } function* o() { try { try { yield* bad(); } catch { print("c"); } yield 2; yield 3; } finally { print("fin"); } } for (const x of o()) { print(x); if (x === 2) break; }

//@ void return
//= fixed: a loop that is left early closes the generator, and `finally` runs
function* g() { try { yield 1; } finally { print("z"); } } function f() { for (const _ of g()) { return; } } print(f());

//@ finally throws
//= fixed: a loop that is left early closes the generator, and `finally` runs
function* g() { try { yield 1; } finally { throw { m: 3 }; } } try { for (const _ of g()) break; print("no"); } catch (e) { print((e as { m: number }).m); }

//@ yield in finally
//= own: a closed generator runs the rest of its `finally` without giving more values
//> 1
//> rest
//> e
function* g() { try { yield 1; } finally { yield 2; print("rest"); } } for (const x of g()) { print(x); break; } print("e");

//@ closure in loop
//= fixed: a loop that is left early closes the generator, and `finally` runs
function* g() { let i = 0; try { while (true) { i++; yield () => i; } } finally { print("i", i); } } const fs: (() => number)[] = []; for (const f of g()) { fs.push(f); if (fs.size() === 3) break; } print(fs[0](), fs[2]());

//@ inner function return is no exit
function* g() { try { yield 1; yield 2; } finally { print("c"); } } for (const x of g()) { const f = () => { return x; }; print(f()); }

//@ destructured loop with break
//= fixed: a loop that is left early closes the generator, and `finally` runs
function* g(): Generator<[number, { a: string }]> { try { yield [1, { a: "x" }]; } finally { print("c"); } } for (const [n, { a }] of g()) { print(n, a); break; } let q = 0; for (q of (function* () { yield 7; yield 8; })()) { break; } print(q);

//@ return in arrow with loop
//= fixed: a loop that is left early closes the generator, and `finally` runs
function* g() { try { yield 5; } finally { print("c"); } } const f = () => { for (const x of g()) return x; return undefined; }; print(f());

//@ loop in generator
//= fixed: a loop that is left early closes the generator, and `finally` runs
function* a() { try { yield 1; yield 2; } finally { print("a"); } } function* b() { for (const x of a()) { if (x === 2) return "r"; yield x; } return "n"; } const it = b(); print(it.next().value, it.next().value);

//@ depth
function* w(n: number): Generator<number> { yield n; if (n > 0) yield* w(n - 1); }
for (const d of [30, 60, 90, 120, 150, 180]) { let c = 0; const [ok] = pcall(() => { for (const _ of w(d)) c++; }); print(d, ok, c); }

//@ rest
//= fixed: a generator can have rest parameters
function* g(a: number, ...r: number[]) { yield a; for (const x of r) yield x; }
for (const x of g(1, 2, 3)) print(x);

//@ default time
//= allowed: names that Luau reserves or can't have are renamed
let n = 0; const next = () => { n += 1; return n; };
function* g(a = next()) { yield a; }
const it = g(); n = 10; print(it.next().value); print(n);

//@ destructure mutated
//= fixed: parameters of a generator are read at the call
function* g({ a }: { a: number }) { yield a; }
const o = { a: 1 }; const it = g(o); o.a = 2; print(it.next().value);

//@ yield star list
//= fixed: `yield*` takes what a loop takes
function* a() { yield* [1, 2]; } print([...a()].size()); for (const x of a()) print(x);

//@ wait
//= fixed: a generator can wait
function* a() { task.wait(0.01); yield 1; } for (const x of a()) print(x);

//@ rest reassigned
//= fixed: a generator can have rest parameters
function* g(...r: number[]) { r.push(9); yield r.size(); r = [1]; yield r.size(); }
for (const x of g(1, 2, 3)) print(x);

//@ default time 2
//= fixed: parameters of a generator are read at the call
let n = 0; const inc = () => { n += 1; return n; };
function* g(a = inc(), b = a + 1) { yield a; yield b; }
const it = g(); n = 10; print(it.next().value); print(it.next().value); print(n);

//@ default undefined passed
function* g(a: number | undefined = 5) { yield a; } for (const x of g(undefined)) print(x); for (const x of g(3)) print(x);

//@ destructure mutated 2
//= fixed: parameters of a generator are read at the call
function* g({ a, b: [c, d] }: { a: number; b: number[] }) { yield a; yield c + d; }
const o = { a: 1, b: [1, 2] }; const it = g(o); o.a = 2; o.b[0] = 50; print(it.next().value); print(it.next().value);

//@ methods
//= fixed: a generator can have rest parameters
class A { x = 1; *m(this: A, a = this.x, ...r: number[]) { yield a; this.x = 7; yield this.x; for (const q of r) yield q; } static *s({ z }: { z: number }) { yield z; } }
const a = new A(); const it = a.m(); a.x = 4; for (const v of it) print(v); for (const v of a.m(1, 2, 3)) print(v); for (const v of A.s({ z: 3 })) print(v);

//@ object method and expression
//= fixed: a generator can have rest parameters
const o = { x: 2, *m(...r: string[]) { for (const v of r) yield v; }, f: function* (a = 1, ...r: number[]) { yield a; yield r.size(); } };
for (const v of o.m("a", "b")) print(v); for (const v of o.f(undefined, 1, 2)) print(v);

//@ throws at call
//= fixed: parameters of a generator are read at the call
const bad = (): number => { throw "x"; }; function* g(a = bad()) { print("body"); yield a; }
try { const it = g(); print("made"); it.next(); } catch { print("caught"); }

//@ tuple rest
function* g(...[a, b = 2]: [number, number?]) { yield a; yield b; } for (const v of g(1)) print(v); for (const v of g(1, 5)) print(v);

//@ closures share parameter
function* g(a: number, f = () => a) { a += 1; yield f(); a += 1; yield f(); } for (const v of g(1)) print(v);

//@ parameter only
function* g({ a }: { a: number }) {} print(g({ a: 1 }).next().done);

//@ rest holes
//= fixed: a generator can have rest parameters
function* g(...r: (number | undefined)[]) { yield r[0]; yield r[2]; } for (const v of g(undefined, 2, 3)) print(v);

//@ generator in generator
//= fixed: a generator can have rest parameters
function* o(...r: number[]) { const inner = function* (...q: number[]) { yield q.size(); yield r.size(); }; for (const v of inner(1, 2)) yield v; } for (const v of o(1, 2, 3)) print(v);

//@ list
//= fixed: `yield*` takes what a loop takes
function* a() { const r = yield* [1, 2]; print(r); yield 3; } for (const x of a()) print(x);

//@ list variable and input
//= allowed: `yield*` takes what a loop takes
function* a(l: number[]): Generator<number, void, number> { yield* l; const x = yield 5; print("got", x); } const it = a([1, 2]); print(it.next().value, it.next(7).value, it.next(8).value, it.next(9).done);

//@ set
//= fixed: `yield*` takes what a loop takes
function* a() { yield* new Set([4]); } for (const x of a()) print(x);

//@ map
//= fixed: `yield*` takes what a loop takes
function* a() { yield* new Map([["k", 4]]); } for (const [k, v] of a()) print(k, v);

//@ string
//= fixed: `yield*` over a string
function* a() { yield* "abé"; yield* ("x" + "y"); } for (const x of a()) print(x);

//@ readonly array and tuple
//= fixed: `yield*` takes what a loop takes
function* a(l: ReadonlyArray<string>, t: [number, string]) { yield* l; yield* t; } for (const x of a(["p"], [1, "q"])) print(x);

//@ nested generator mix
//= fixed: `yield*` takes what a loop takes
function* b() { yield 1; return 7; } function* a() { const r = yield* b(); yield r; yield* [...b()]; } for (const x of a()) print(x);

//@ as expression inside call order
//= refused only here, noAny: the value of `yield*` over a list has no type
const f = (...a: unknown[]) => print(...a); let n = 0; const c = () => { n++; return n; };
function* a() { f(c(), yield* [10, 20], c()); yield* (yield* [1], [2]); } for (const x of a()) print(x, n);

//@ iterable typed
function* b(): Generator<number> { yield 1; yield 2; } function* a(i: Iterable<number>) { yield* i; } for (const x of a(b())) print(x);

//@ union
//= refused only here, noMacroUnion: what `yield*` runs over has to be known
function* a(i: Array<number> | Set<number>) { yield* i; } for (const x of a([1])) print(x);

//@ iterable function
//= own: `yield*` takes what a loop takes
//> 1
//> 2
//> 3
function it() { let i = 0; return (() => { i += 1; return i < 4 ? i : undefined; }) as unknown as IterableFunction<number>; }
function* a() { yield* it(); } for (const x of a()) print(x);

//@ recursive tree
interface T { v: number; k: T[] } function* walk(t: T): Generator<number> { yield t.v; for (const c of t.k) yield* walk(c); }
print([...walk({ v: 1, k: [{ v: 2, k: [{ v: 3, k: [] }] }, { v: 4, k: [] }] })].join(","));

//@ mutate while yielding
//= fixed: `yield*` takes what a loop takes
function* a(l: number[]) { yield* l; } const l = [1, 2]; let i = 0; for (const x of a(l)) { print(x); if (i++ < 2) l.push(x * 10); }

//@ conditional operand
//= fixed: `yield*` takes what a loop takes
function* a(b: boolean) { yield* b ? [1, 2] : [3]; yield* b ? "ab" : "c"; } for (const x of a(false)) print(x); for (const x of a(true)) print(x);

//@ value used
//= refused noAny
function* a(): Generator<number, string> { return (yield* [1]) === undefined ? "u" : "d"; } const it = a(); it.next(); print(it.next().value);

//@ in try and loop
//= fixed: `yield*` takes what a loop takes
function* a() { for (const n of [1, 2]) { try { yield* [n, n * 2]; if (n === 1) continue; } finally { print("f", n); } print("end"); } } for (const x of a()) print(x);

//@ wait 2
//= fixed: a generator can wait
function* a() { task.wait(0.01); yield 1; task.wait(0.01); yield 2; task.wait(0.01); } for (const x of a()) print(x); print("end");

//@ wait then return
//= fixed: a generator can wait
function* a(): Generator<number, string, number> { const i = yield 1; task.wait(0.01); print("in", i); return "r"; } const it = a(); print(it.next().value); const r = it.next(5); print(r.value, r.done); print(it.next().done, it.next().value);

//@ wait then throw
//= fixed: a generator can wait
function* a() { yield 1; task.wait(0.01); throw "x"; } const it = a(); it.next(); try { it.next(); } catch (e) { print("caught", (e as string).size() > 0); } print(it.next().done);

//@ throw directly
//= fixed: a thrown value arrives as it was, without a position for each time that it passes on
function* a() { yield 1; throw { code: 5 }; } const it = a(); it.next(); try { it.next(); } catch (e) { print((e as { code: number }).code); } print(it.next().done);

//@ spread and nested waits
//= fixed: a generator can wait
function* a() { for (const i of [1, 2, 3]) { task.wait(); yield i; } } function* b() { yield* a(); task.wait(); for (const x of a()) yield x * 10; } print([...b()].join(","));

//@ order of effects
const log: string[] = []; const p = (s: string) => { log.push(s); return s; };
function* a(): Generator<string, void, string> { const o = { v: "o" }; const r = p("a") + (yield p("b")) + o.v + (yield p("c")) + p("d"); log.push(r); let x = "x"; const f = [x, yield "q", x = "z", x]; log.push(f.join("|")); }
const it = a(); it.next(); it.next("1"); it.next("2"); it.next("3"); print(log.join(" "));

//@ reentrant
let it!: Generator<number>; function* a() { try { it.next(); } catch { print("busy"); } yield 1; } it = a(); print(it.next().value);

//@ user names
function* a() { const _yield = 5; yield _yield; const f = function* () { yield _yield + 1; }; yield* f(); } for (const x of a()) print(x);

//@ in async
//= fixed: a generator can wait
async function f() { function* a() { task.wait(0.01); yield 1; } for (const x of a()) print(x); return 3; } f().then(v => print(v));

//@ yield in template and call
function* a(): Generator<number, void, string> { print(`${yield 1}-${yield 2}`); print(yield 3, yield 4); } const it = a(); it.next(); for (const i of ["a", "b", "c", "d"]) it.next(i);

//@ infinite take
function* n() { let i = 0; while (true) yield i++; } let s = 0; for (const x of n()) { if (x > 100) break; s += x; } print(s);

//@ destructure
//= fixed: a generator can wait
function* n() { yield 1; task.wait(); yield 2; yield 3; } const [p, , q] = n(); print(p, q); const [z, ...rest] = n(); print(z, rest.size());

//@ yield nothing
function* a() { yield; yield undefined; } let c = 0; for (const x of a()) { print(x); c++; } print(c);

//@ generator rethrow
//= fixed: a thrown value arrives as it was, without a position for each time that it passes on
function* g() { yield 1; error("boom"); } let k: unknown; const it = g(); it.next(); try { it.next(); } catch (e) { k = e; } print((k as string).size() < 40);

//@ generator
//= fixed: a thrown value arrives as it was, without a position for each time that it passes on
function* g() { try { yield 1; throw 2; } catch (e) { yield e as number; } try { const x: unknown = yield 3; return x; } catch { yield 9; } } for (const x of g()) print(x);

//@ closing loops in try catch
//= fixed: a loop that is left early closes the generator, and `finally` runs
function* g() { try { yield 1; yield 2; } finally { print("cl"); } } function f(a: boolean) { for (const x of g()) { try { if (a) return x; throw 1; } catch { return "c" + x; } } } print(f(true), f(false)); function h() { try { for (const x of g()) return x; } catch { return 0; } } print(h()); function k() { for (const x of g()) { try { throw 1; } catch { break; } } return "k"; } print(k());

//@ generator parameter named like temp and nested default
//= fixed: `yield*` takes what a loop takes
function* g(a = [1, 2], { b = a.size() }: { b?: number } = {}) { yield* a; yield b; } print([...g()].join(","), [...g([5], { b: 9 })].join(","));

//@ generator return in try finally
function* g(): Generator<number, string> { try { yield 1; return "r"; } finally { print("f"); } } const it = g(); print(it.next().value); print(it.next().value); print(it.next().done);

//@ generator in class with this and loops
class T { v = [1, 2, 3]; *each(min = 0) { for (const x of this.v) { if (x < min) continue; yield x; } } sum() { let s = 0; for (const x of this.each(2)) s += x; return s; } } print(new T().sum());

//@ yield inside call args and try
function* g(): Generator<number, void, number> { try { print(math.max(yield 1, yield 2)); } catch { } } const it = g(); it.next(); it.next(5); it.next(3);

//@ for of generator with let captured and continue
const fs: (() => number)[] = []; function* g() { yield 1; yield 2; yield 3; } for (let x of g()) { if (x === 2) continue; x += 10; fs.push(() => x); } print(fs.map(f => f()).join(","));

//@ return from nested loops in try in generator loop
//= fixed: a loop that is left early closes the generator, and `finally` runs
function* g(n: string) { try { yield 1; yield 2; } finally { print("c" + n); } } function f() { for (const a of g("a")) { try { for (const b of g("b")) { if (b === 2) continue; for (const q of [1]) { if (q === 1) return a + b + q; } } } finally { print("fin"); } } return 0; } print(f());

//@ map set iteration with break inside generator loop
//= fixed: a function is written before the first statement that may call it
function* g() { try { yield 1; yield 2; } finally { print("closed"); } } outer(); function outer() { for (const x of g()) { for (const [k] of new Map([["a", 1]])) { if (k === "a") break; } while (true) { break; } print(x); } }

//@ spread in args from generator
function* g() { yield 3; yield 9; } print(math.max(1, ...g())); const m = new Map<string, number>([...(function* () { yield ["a", 1] as [string, number]; })()]); print(m.get("a"));

//@ async generator
//= kept: an awaited value that is there arrives at once in Luau
const s = async (n: number): Promise<number> => n <= 0 ? 0 : s(n - 1); s(2).then((v) => print(v)); const g = function* (n: number): Generator<number> { if (n > 0) { yield n; yield* g(n - 1) } }; for (const x of g(3)) print(x);

//@ generator 2
//= fixed: a function is written before the first statement that may call it
for (const x of gen()) print(x);
function* gen() { yield 1; yield* gen2(); }
function* gen2() { yield 2 }

//@ spread
//= fixed: a function is written before the first statement that may call it
const it = [...gen()];
print(it.size());
function* gen() { yield 1; yield 2 }

//@ yield based
//= fixed: a function is written before the first statement that may call it
function* g() { yield one(); yield two(); function one() { return 1 } function two() { return 2 } }
for (const x of g()) print(x);

//@ generator 3
function* g(xs: number[]) { for (let i = 0; i < xs.size(); i++) { if (i === 1) continue; yield xs[i]; } } for (const x of g([1, 2, 3])) print(x);

//@ generator 4
function* g(x: number) { switch (x) { case 1: yield 1; break; case 2: yield 2; return; default: yield 0; } yield 9; } for (const v of g(1)) print(v); for (const v of g(2)) print(v); for (const v of g(3)) print(v);

//@ discard in generator and async
function* gen(b: boolean): Generator<number> { b && (yield 1); b ? yield 2 : yield 3; yield 4; } for (const x of gen(true)) print(x); for (const x of gen(false)) print(x);

//@ generator early
//= fixed: a function is written before the first statement that may call it
function f() { return [...items()]; function* items() { yield 1; yield* more(); } function* more() { yield 2 } } print(f().join(","));

//@ next without a value
//= fixed: `next()` without a value gives the `yield` the value `undefined`
function* g(): Generator<number, void, number | undefined> { print(tostring(yield 1)); const l = [tostring(yield 2)]; l.push(tostring(yield 3)); print(l.join(" ")); }
for (const x of g()) print(x); const it = g(); it.next(); it.next(5); it.next(); it.next();
