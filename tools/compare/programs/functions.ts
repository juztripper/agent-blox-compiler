//@ 1
let o = {x:1}; const g=()=>{print("g"); return o}; const h=()=>{print("h"); o={x:100}; return 5}; g().x += h(); print(o.x);

//@ 2
const f=(a:number,b=a+1,c=()=>a+b)=>{a=10; return c()}; print(f(1));

//@ 3
const o={ a:1, m(){return this.a}, n:{ b:2, k(){ return this.b } } }; print(o.m(), o.n.k()); print((o.m)(), (o["m"])(), o["n"]["k"]());

//@ 4
const f=(x:unknown)=>!!x; print(f(0),f(""),f({}),f(0/0),f("0"));

//@ 5
const tag=(s:TemplateStringsArray,...v:unknown[])=>s.join("|")+v.size(); print(tag`a${1}b${2}c`, tag``, tag`x`);

//@ 6
//= fixed: a function is written before the first statement that may call it
print(f()); function f(){ return g() } function g(){ return 5 }

//@ 7
//= fixed: a function is written before the first statement that may call it
function outer(){ return inner(); function inner(){ return 7 } } print(outer());

//@ 8
let x=1; { let x=2; { let x=3; print(x) } print(x) } print(x); const y=1; const g=(y:number)=>{ const h=y; { const y=h+1; return y } }; print(g(5));

//@ 9
let x=1; { const f=()=>x; { let x=2; print(f(),x) } } const z=x; { const x=z+1; print(x) }

//@ 10
const a=1; function f(a2=a){ const a=5; return a+a2 } print(f());

//@ 11
let f: ()=>number; { let x=0; f=()=>++x } print(f(),f());

//@ 12
const o={ v:1, mk(){ return { v:2, arr:()=>this.v, self(){return this.v} } } }; print(o.mk().arr(), o.mk().self());

//@ 13
//= kept: an argument that is nothing at the end isn't counted
const f=(...a:unknown[])=>a.size(); const v=()=>{}; print(f(v()),f(v(),1),f(1,v()));

//@ 14
let f=(x:number)=>x; print(f((f=(x)=>x*100,2))); const o={m:(x:number)=>x}; print(o.m((o.m=(x)=>x*100,3)));

//@ 15
const x=1; { const y=()=>x+1; const x2=y(); print(x2); } { const f=()=>x; print(f()); } { const f=()=>z; const z=9; print(f()) }

//@ 16
const x=1; { const f=()=>x; const x=2; print(f()) }

//@ 17
const x=1; { print(x); { const x=3; print(x) } const g=()=>x; print(g()) }

//@ 18
function a(){ return b() } const c=5; function b(){ return c } print(a());

//@ 19
const f=()=>{ const r=()=>h(); const h=()=>i(); const i=()=>42; return r() }; print(f());

//@ 20
{ let v:number; const g=()=>v; v=3; print(g()) } { const h=()=>w; let w:number|undefined; print(h()); w=1; print(h()) }

//@ 21
let x=1; const f=()=>{ x=x+1; return x }; { let x=f(); print(x) } { const y=x, x2=y+1; print(x2) } print(x);

//@ 22
const x=10; const h=(x=20,y=x)=>x+y; print(h()); function q(cb=()=>x){ const x=99; return cb()+x } print(q());

//@ 23
const o={}; const fn=()=>o; fn()[("k") as never]=1 as never; print((o as {k:number}).k);

//@ 24
function ov(x:number):number; function ov(x:string):string; function ov(x:unknown){ return x as never } print(ov(1),ov("a"));

//@ row function
function f(): [number, number] | undefined { return undefined; }
print(f() === undefined);

//@ optional method this
//= fixed: a function that is assigned to a method gets its `self`
interface T { v: number; m?(): number } const t: T = { v: 5 }; t.m = function () { return this.v; }; print(t.m());

//@ required
//= fixed: a function that is assigned to a method gets its `self`
interface T { v: number; m(): number } const t: T = { v: 5, m: () => 1 }; t.m = function () { return this.v; }; print(t.m());

//@ optional arrow
interface T { v: number; m?(): number } const t: T = { v: 5 }; t.m = () => 3; print(t.m());

//@ optional arrow param
//= refused expectedMethodGotFunction
interface T { v: number; m?(x: number): number } const t: T = { v: 5 }; t.m = (x) => x + 3; print(t.m(1));

//@ optional function param
//= allowed: a function that is assigned to a method gets its `self`
interface T { v: number; m?(x: number): number } const t: T = { v: 5 }; t.m = function (x) { return x + this.v; }; print(t.m(1));

//@ required arrow param
//= refused expectedMethodGotFunction
interface T { v: number; m(x: number): number } const t: T = { v: 5, m(x) { return x; } }; t.m = (x) => x + 3; print(t.m(1));

//@ callback to method
//= refused expectedMethodGotFunction
interface T { v: number; m?(x: number): number } const f = (x: number) => x + 3; const t: T = { v: 5 }; t.m = f; print(t.m(1));

//@ in literal
interface T { v: number; m?(x: number): number } const t: T = { v: 5, m: function (x) { return x + this.v; } }; print(t.m!(1));

//@ in literal arrow
//= refused expectedMethodGotFunction
interface T { v: number; m?(x: number): number } const t: T = { v: 5, m: (x) => x + 1 }; print(t.m!(1));

//@ simple
const add = (a: number, b = 2, ...r: number[]) => a + b + r.size(); print(add(1), add(1, 1, 1));

//@ recursion
const fib = (n: number): number => (n < 2 ? n : fib(n - 1) + fib(n - 2)); print(fib(10)); const f2 = function (n: number): number { return n === 0 ? 0 : f2(n - 1) }; print(f2(3));

//@ mutual same statement
const a = (n: number): boolean => n === 0 || b(n - 1), b = (n: number): boolean => n !== 0 && a(n - 1); print(a(4), b(4));

//@ mutual two statements
const a = (n: number): boolean => n === 0 || b(n - 1); const b = (n: number): boolean => n !== 0 && a(n - 1); print(a(4), b(4));

//@ let
let f = (n: number): number => n === 0 ? 0 : f(n - 1); const k = f; f = () => 9; print(k(2), f(1));

//@ cast
const f = ((n: number) => n + 1) as (n: number) => number; const g = <T,>(x: T) => x; print(f(1), g(2)); type C = { (n: number): number; extra?: number }; const c: C = (n) => n; print(c(3));

//@ used before in closure
const later = () => x(); const x = () => 8; print(later());

//@ in destructuring default
const { f = () => 3 } = {} as { f?: () => number }; const [g = (): number => 4] = [] as (() => number)[]; print(f(), g());

//@ earlier part
const a = 1, b = () => a, { c, d = () => b() + c } = { c: 2 } as { c: number, d?: () => number }; print(b(), d());
for (let i = 0, j = () => i, k = () => j(); i < 1; i++) print(k());

//@ main first
//= fixed: a function is written before the first statement that may call it
main();
function main() { print("main"); }

//@ transitive
//= fixed: a function is written before the first statement that may call it
print(f()); function g(): number { return 5 } function f(): number { return g() }

//@ transitive reverse
//= fixed: a function is written before the first statement that may call it
print(f()); function f(): number { return g() } function g(): number { return h() + 1 } function h() { return 1 }

//@ cycle
//= fixed: a function is written before the first statement that may call it
print(isEven(5), isOdd(5));
function isEven(n: number): boolean { return n === 0 ? true : isOdd(n - 1) }
function isOdd(n: number): boolean { return n === 0 ? false : isEven(n - 1) }

//@ map helper
//= fixed: a function is written before the first statement that may call it
const a = [1, 2, 3];
print(a.map(helper).join(","));
function helper(x: number) { return x * 2 }

//@ if else both return
//= fixed: a function is written before the first statement that may call it
function f(x: boolean) { if (x) { return g(); } else { return 2 } function g() { return 1 } }
print(f(true), f(false));

//@ captures later const
//= own: a function is written before the first statement that may call it
//> -1 30
const r = compute(2);
const LIMIT = 10;
print(r, compute(3));
function compute(n: number): number { return LIMIT === undefined ? -1 : n * LIMIT }

//@ api object
//= fixed: a function is written before the first statement that may call it
const api = { start, stop };
api.start(); api.stop();
function start() { print("start") }
function stop() { print("stop") }

//@ closure called later
//= fixed: a function is written before the first statement that may call it
const run = () => helper();
print("x");
print(run());
function helper() { return 3 }

//@ mutual isOdd stays
function isEven(n: number): boolean { return n === 0 ? true : isOdd(n - 1) }
function isOdd(n: number): boolean { return n === 0 ? false : isEven(n - 1) }
print(isEven(4));

//@ connect
//= fixed: a function is written before the first statement that may call it
const list: Array<() => void> = [];
list.push(() => hello("a"));
for (const f of list) f();
function hello(s: string) { print("hello", s) }

//@ obj assign
//= fixed: a function is written before the first statement that may call it
const o: { run?: () => void } = {};
o.run = () => hello("b");
o.run();
function hello(s: string) { print("hello", s) }

//@ overloads
//= fixed: a function is written before the first statement that may call it
print(add(1, 2), add("a", "b"));
/** numbers */
function add(a: number, b: number): number;
/** strings */
function add(a: string, b: string): string;
// the body
function add(a: unknown, b: unknown): unknown { return typeIs(a, "number") ? a + (b as number) : (a as string) + (b as string) }

//@ shadowed names
//= own: a function is written before the first statement that may call it
//> 2
//> 1
const helper = 1;
{
	print(use());
	const x = 5;
	function use() { return helper() + (x ?? 0) }
	function helper() { return 2 }
}
print(helper);

//@ shadow param
//= fixed: a function is written before the first statement that may call it
function outer(cb: () => number) { return cb(); function cb2() { return 1 } }
print(outer(() => 9));
function go(helper: () => string) { return helper() }
print(go(() => "param"), helper());
function helper() { return "fn" }

//@ object pattern captured
//= own: a function is written before the first statement that may call it
//> - -
//> 1 2
print(show());
const { p, q: { r } } = { p: 1, q: { r: 2 } };
print(show());
function show() { return `${p ?? "-"} ${r ?? "-"}` }

//@ closure per iteration
//= fixed: a function is written before the first statement that may call it
const fns: Array<() => number> = [];
for (let i = 0; i < 3; i++) { fns.push(get); const k = i * 10; function get() { return i + k } }
for (const f of fns) print(f());

//@ arrow body
//= fixed: a function is written before the first statement that may call it
const f = (n: number) => { if (n > 0) return pos(n); return neg(n); function pos(x: number) { return `+${x}` } function neg(x: number) { return `n${x}` } };
print(f(1), f(-1));

//@ iife
//= fixed: a function is written before the first statement that may call it
const v = (() => helper())();
print(v);
function helper() { return 3 }

//@ default param
//= fixed: a function is written before the first statement that may call it
function a(x = later()) { return x }
print(a());
function later() { return "l" }

//@ mutated counter
//= fixed: a function is written before the first statement that may call it
let n = 0;
tick(); tick();
print(n);
function tick() { n++; if (n < 5) tock() }
function tock() { n += 10 }

//@ let declared after
//= own: a function is written before the first statement that may call it
//> 1
tick();
let n = 0;
tick();
print(n);
function tick() { n = (n ?? 100) + 1 }

//@ return api object
//= fixed: a function is written before the first statement that may call it
function make() { const api = { go: () => help() }; return api; function help() { return "h" } }
print(make().go());

//@ unused after return
function make() { return 1; function unused() { return 2 } }
print(make());

//@ nested functions in blocks
//= fixed: a function is written before the first statement that may call it
function f(a: number) { if (a > 1) { return wrap(a) } for (const i of [1]) { if (i === a) { return deep(); function deep() { return wrap(7) } } } return 0; function wrap(n: number) { return n + 1 } }
print(f(0), f(1), f(2));

//@ reassigned function param same name
//= fixed: a function is written before the first statement that may call it
function f(cb?: () => number) { cb ??= dflt; return cb(); function dflt() { return 4 } }
print(f());

//@ recursion local
//= fixed: a function is written before the first statement that may call it
function f() { return walk(3); function walk(n: number): string { return n === 0 ? "." : `${n}${walk(n - 1)}` } }
print(f());

//@ var captured in between with side effects
//= own: a function is written before the first statement that may call it
//> a,use a nil,b,use a b
const log: string[] = [];
function note(s: string) { log.push(s); return s }
const a = note("a");
use();
const b = note("b");
use();
function use() { note(`use ${a} ${b ?? "nil"}`) }
print(log.join(","));

//@ function used as value only non running
//= fixed: a function is written before the first statement that may call it
const handlers = { a: onA, b: { c: onB } };
const order = [onB, onA];
function onA() { return dep() + "a" }
const mid = "M";
function onB() { return dep() + "b" }
function dep() { return mid }
print(handlers.a(), handlers.b.c(), order[0]());

//@ closure in const, returned
//= fixed: a function is written before the first statement that may call it
function f() { const get = () => val(); if (get === undefined) return; print(get()); function val() { return 1 } }
f();

//@ long chain
//= fixed: a function is written before the first statement that may call it
print(a1());
function a1(): number { return a2() } function a4() { return 4 } function a3() { return a4() } function a2() { return a3() }

//@ function returned before
//= fixed: a function is written before the first statement that may call it
function counter() { let n = 0; return { inc, get: () => n }; function inc() { n++; return n } } const c = counter(); c.inc(); c.inc(); print(c.get());

//@ type only merges
//= fixed: a function is written before the first statement that may call it
interface main { a: number } main(); function main() { print("m") } type helper = number; const q: helper = help2(); print(q); function help2() { return 4 }

//@ object with method refs
const o = { on: { a: ha }, run() { return this.on.a(2) } }; print(o.run()); function ha(n: number) { return n * k } const k = 3;

//@ shadow in nested function param default
//= fixed: a function is written before the first statement that may call it
const f = (g = h) => g(); print(f()); function h() { return "h" } print(f(() => "own"));

//@ reassigned function
//= fixed: a function is written before the first statement that may call it
let h = first; print(h()); function first() { return 1 } h = second; print(h()); function second() { return 2 }

//@ comments before moved
//= fixed: a function is written before the first statement that may call it
go(); // call it
// about go
// second line
function go() { /* inner */ print("go"); }
/* trailing */

//@ operand that a later argument changes
let n = 1; const o = { n: 1 }; const bump = () => ++n; const up = () => ++o.n;
print(1 + n, bump(), 10 * n, bump(), n - 1); print(1 + o.n, up(), 10 * o.n, up(), -o.n);
print([1 + n, bump(), 2 * n, n].join(), { a: 1 + o.n, b: up(), c: 3 + o.n }.a); const s = "a" + n + bump() + `${1 + n}` + bump() + n; print(s);

//@ operand of a method that a later argument changes
let k = 1; class Sum { total = 0; add(a: number, b: number, c: number) { this.total += a * 100 + b * 10 + c; return this; } }
let sum = new Sum(); const other = new Sum(); print(sum.add(1 + k, (k += 1), 5 - k).add(k, 2 * k, k++).total);
print(sum.add(1, ((sum = other), 2), 3).total, other.total, sum === other);
//@ patterns read in order
interface Item { id: string; count?: number; stats: { hp: number; armor?: number } }
const item: Item = { id: "a", stats: { hp: 1 } };
const change = () => { item.stats = { hp: 9, armor: 8 }; return 2; };
function use({ id, count = change(), stats: { hp, armor = hp } }: Item, [first, second]: [number, number]) { print(id, count, hp, armor, first, second); }
use(item, [1, 2]);
const { stats: { hp, armor }, id, ...rest } = item;
print(hp, armor, id, next(rest)[0]);
for (const { id, stats: { hp: _item } } of [item]) print(id, _item);
//@ async functions of every kind
const mark = (value: string) => <T extends object>(target: T, key: string) => print(value, key);
const early = () => later(1);
async function later(value: number): Promise<number> { return value > 3 ? value : later(value + 1); }
const list = [1, 2].map(value => { const each = async () => value; return each; });
class Base { async load(value: number) { return `base ${value}`; } }
class Loader extends Base {
	count = 1;
	readonly field = async (value: number) => value + this.count;
	static fixed = async () => "fixed";
	@mark("load") async load(value: number) { return `${await super.load(value)} loader`; }
	static async make() { return new this(); }
}
(async () => {
	print(await early(), await list[1](), await Loader.fixed());
	const loader = await Loader.make();
	print(await loader.load(1), await loader.field(5));
	const read = async ({ count }: Loader) => count;
	print(await read(loader));
})();
//@ native functions
/** @native */
const step = (values: number[], by: number) => { try { return values.map(/** @native */ value => value + by); } finally { print("done"); } };
class Counter { constructor(private count = 0) {} /** @native */ next() { return ++this.count; } /** @native */ readonly last = () => this.count; }
/** @native */
function* upTo(count: number) { for (let i = 0; i < count; i++) yield i; }
const counter = new Counter(5);
print(step([1, 2], 3).join(), counter.next(), counter.last(), [...upTo(3)].join());
