//@ 1
namespace N { export let c=0; export function inc(){ c++; return c } export namespace M { export const z=()=>c } } N.inc(); N.c+=5; print(N.c, N.M.z());

//@ 2
const g=()=>E.B; enum E{A,B} print(g()); const q=()=>N.v; namespace N{ export const v=4 } print(q());

//@ 3
namespace A{ export let x=1; export const setX=(v:number)=>{x=v}; export function g(){return x} } A.setX(5); print(A.x,A.g()); A.x=7; print(A.g());

//@ 4
namespace A{ export const [p,q]=[1,2]; export const {r}={r:3}; export class K{v=p} export enum E{Z=9} } print(A.p,A.q,A.r,new A.K().v,A.E.Z);

//@ 5
namespace A.B.C{ export const v=1; } print(A.B.C.v); import D=A.B.C; print(D.v); import vv=A.B.C.v; print(vv);

//@ 6
//= refused noExportAssignmentLet, noExportLetTwice
export let a=1; export function inc(){ a++; return a } inc(); print(a); export {a as b}; let c=1; export {c}; c=5; const q=()=>{c++; return c}; print(q()); export default c;

//@ 7
export const {x,y:[z]}={x:1,y:[2]}; export let w:number; w=3; [w]=[9]; ({w}={w:10}); w++; w+=2; print(w); for(w of [1,2]){} print(w);

//@ 8
export let n:number|undefined; n??=5; n&&=6; print(n); const o={n,k:n}; print(o.n,`${n}`); export namespace N{ export let v=1; v++; } print(N.v); { const n=7; print(n) }

//@ 9
let c=1; export {c as d,c}; [c]=[4]; c++; print(c); function f(c:number){c++; return c} print(f(1),c); for(c=0;c<3;c++){} print(c);

//@ 10
//= fixed: a function is written before the first statement that may call it
export const f=()=>g(); print(f()); export function g(){return 3}

//@ 11
let c=1; export {c}; const run=(f:()=>void)=>f(); run(()=>{c=9}); print(c); const o={c:0}; ({c}=o); print(c); (c as number)++; print(c); c=c+(c=5); print(c);

//@ 12
let c=1; c++; export {c as d}; print(c);

//@ 13
//= own: `exports` and `require` are ordinary names
//> 5 2
const exports=5; export let x=1; x++; print(exports,x);

//@ 14
//= allowed: names that Luau reserves or can't have are renamed
namespace math{ export const y=1 } print(math.y);

//@ 15
//= allowed: names that Luau reserves or can't have are renamed
namespace N{ export const x=1 } import error=N.x; print(error);

//@ 16
namespace N{ export class A{ v=1 } export const mk=()=>A } class B extends N.A{ w=2 } class C extends N.mk(){ z=3 } print(new B().v,new C().v); const cs=[class{ q=1 }]; class D extends cs[0]{} print(new D().q); class G<T>{ constructor(readonly t:T){} } class H extends G<string>{} print(new H("s").t);

//@ 17
//= fixed: a function is written before the first statement that may call it
namespace N{ export const x=f(); function f(){return 1} } print(N.x);

//@ namespace container
//= fixed: a name of the compiler's own never hides one of the program
namespace N { export let v = 1; export function f() { (() => { const _container = 3; return [v + _container]; })().forEach((x) => print(x)); } } N.f();

//@ namespace export inline
namespace N { export const k = 2; export const l = [1, 2].map((x) => x * k); export let q = 0; [1, 2].forEach((x) => { q += x; }); } print(N.l.join(), N.q);

//@ export const inline
export const k = [1, 2].map((x) => x + 1); export let q = 1; k.forEach((x) => { q += x; }); print(k.join(), q);

//@ copy in loop header
const list = [1, 2, 3];
for (const x of [...list]) {
	if (x === 2) {
		list.push(20);
		continue;
	}
	list.remove(list.indexOf(x));
}
print(list.join(","));

//@ exported and hoisted
export let counter = 0;
export function bump(by = 1) {
	counter += by;
	return report();
}
export const history: number[] = [];
function report() {
	history.push(counter);
	return history.size() > 1 ? `#${history.size()}` : "first";
}
print(bump(), bump(2), counter, history.join(","));
export default class Holder {
	list = [...history];
}
print(new Holder().list.size());

//@ namespace loops
//= fixed: a function is written before the first statement that may call it
namespace Math2 {
	export const table2 = build(4);
	function build(n: number) {
		const out: number[] = [];
		for (let i = 0; i < n; i++) {
			if (i === 2) continue;
			out.push(square(i));
		}
		return out;
	}
	export function square(n: number) {
		return n * n;
	}
}
print(Math2.table2.join(","), Math2.square(5));

//@ odd namespace
//= allowed: names that Luau reserves or can't have are renamed
namespace größe { export const end = 1; export namespace ä { export const nil = 2; export function local() { return nil + end; } } export let then = 3; export function up() { then++; } } import kurz = größe.ä; größe.up(); print(größe.end, kurz.nil, größe.ä.local(), größe.then);

//@ exports
export const f = () => 1; export let h = () => 2; h = () => 3; print(f(), h()); export default () => 5;

//@ namespace
namespace N { export const f = () => g(); const g = () => 4; export const r = (n: number): number => n === 0 ? 7 : r(n - 1); } print(N.f(), N.r(3));

//@ namespace 2
//= fixed: a function is written before the first statement that may call it
namespace N { export const v = make(); export function make() { return 3 } function other() { return 4 } }
print(N.v, N.make());

//@ namespace outer
//= fixed: a function is written before the first statement that may call it
namespace N { export const v = make(); }
function make() { return 3 }
print(N.v);

//@ closure not called before
export const run = () => helper();
class C { m() { return helper() } }
function helper() { return 3 }
print(run(), new C().m());

//@ export default
export default main;
function main() { return helper() }
function helper() { return 1 }
print(main());

//@ exported early
//= fixed: a function is written before the first statement that may call it
export const table1 = { a: go(), b: go };
export function go() { return 4 }
print(table1.a, table1.b());

//@ directive header
//= fixed: a function is written before the first statement that may call it
//!native
//!strict
// This module starts the game.

// start now
main();

// helpers

/** the main thing */
function main() { print("main") }
// trailing

//@ directive only
//= fixed: a function is written before the first statement that may call it
//!native
main();
function main() { print("main") }

//@ in function header
//= fixed: a function is written before the first statement that may call it
function f() {
	// first, call it

	// now
	g();
	// g is here
	function g() { print("g") }
	// end
}
f();

//@ enum namespace export let
export let state = 0;
step();
export function step() { state += 1; inner.add(); }
namespace inner { export function add() { } }
step();
print(state);

//@ export default named
export default class Foo { v = 1; static s = 2 } print(new Foo().v, Foo.s);

//@ exported
export let total = 0; const n = [3][0]; for (let i = 0; i < n; total += i, i++) { if (i === 1) continue; } print(total);

//@ namespace const fn and class
namespace NS { export const go = () => helper(3); export class K { v = go(); w = 1; z = 2 } function helper(n: number) { return n + inner } const inner = 5; } print(NS.go(), new NS.K().v);

//@ var used only later is const
const cfg = load(); print(cfg.a); function load() { return { a: DEFAULTS.a } } namespace DEFAULTS { export const a = 1 }

//@ import of a value that its module changes later
//= fixed: an `export let` is read from its module each time
import { count, bump } from "./counter";
print(count); bump(); print(count, bump(), count);
const read = () => count; bump(); print(read());
//@@ counter
export let count = 1;
export function bump() { count += 1; return count; }

//@ import below the code that uses it
//= fixed: an import is loaded before the code that uses it
print(greet("a"), twice(2));
function twice(n: number) { return double(n) + ZERO; }
import { greet } from "./greet";
import { double, ZERO } from "./double";
//@@ greet
print("greet loads");
export const greet = (name: string) => `hello ${name}`;
//@@ double
print("double loads");
export const ZERO = 0;
export function double(n: number) { return n * 2; }

//@ import and namespace import and default
import shape, { area, type Square } from "./shape";
import * as all from "./shape";
const small: Square = { side: 2 };
print(shape.side, area(small), all.area(shape), all.default === shape);
//@@ shape
export interface Square { side: number }
const shape: Square = { side: 3 };
export const area = ({ side }: Square) => side * side;
export default shape;

//@ exported again under another name
import { first as one, second, value, name as label } from "./index2";
print(one(), second(), value, label);
//@@ index2
export { first, value } from "./parts";
export * from "./more";
import { second as two } from "./parts";
export const second = () => two() * 10;
//@@ parts
export const first = () => 1;
export function second() { return 2; }
export const value = "v";
//@@ more
export const name = "more", second = () => -1;

//@ exported again from an import that changes
//= own: an `export let` that a file exports again is a copy, with a warning
//> 1
//> 1
import { level, up } from "./relay";
print(level); up(); print(level);
//@@ relay
import { level, up } from "./source";
export { level, up };
//@@ source
export let level = 1;
export const up = () => { level++; };

//@ two modules that import each other, the second time in a function
//= kept: an awaited value that is there arrives at once in Luau
import { a } from "./a";
print(a(3));
//@@ a
import { b } from "./b";
export const a = (n: number): string => (n <= 0 ? "a" : b(n - 1));
//@@ b
export function b(n: number): string { if (n <= 0) return "b"; import("./a").then((m) => print("loaded", m.a(0))); return `b${n}`; }

//@ class and enum from another module
import { Animal, Kind } from "./animal";
class Dog extends Animal { kind = Kind.Dog; override speak() { return `${super.speak()} woof`; } }
const dog = new Dog("Rex"); print(dog.speak(), dog.kind, dog instanceof Animal, Kind[dog.kind], Animal.made);
//@@ animal
export enum Kind { Cat, Dog }
export class Animal { static made = 0; constructor(readonly name: string) { Animal.made++; } speak() { return this.name; } }

//@ modules with names that Luau reserves
//= allowed: names that Luau reserves or can't have are renamed
import { end, repeat as again, type } from "./until";
import local from "./until";
print(end, again(2), type.nil, local);
//@@ until
export const end = 1;
export function repeat(n: number) { return n * end; }
export const type = { nil: "none" };
export default "default";

//@ a module that fails to load
import("./broken").then(() => print("no"), (e) => print("failed", (tostring(e).find("too bad")[0] ?? 0) > 0));
//@@ broken
print("broken loads");
export const x = 1;
error("too bad", 0);

//@ export let of a pattern
//= fixed: each name of `export let [a, b] = …` is exported
import { c, up, ok, v, a, b, x, y, z, q, d, h, get } from "./t"; print(c, ok, v, a, b, x, y, z, q, d, h); up(); print(c, v, b, x, z, q, h, get().join());
//@@ t
export let [c] = [5]; export let [ok, v] = pcall(() => 7); export let a = 1, [b] = [2]; export let [x, [y], { z }] = [1, [2], { z: 3 }] as const as [number, [number], { z: number }]; export let [q = 9] = [undefined as number | undefined]; export const [d] = [4];
export let [h, , ...rest] = [1, 2, 3, 4];
export function up() { c++; (v as number)++; b *= 10; x = y; z += 1; q += 1; h--; rest = [h, 7]; } export const get = () => rest;

//@ let of a pattern in a namespace
//= fixed: each name of `export let [a, b] = …` is exported
namespace N { export let [a, b = 3] = [1]; export function up() { a++; b++; } } print(N.a, N.b); N.up(); print(N.a, N.b);
