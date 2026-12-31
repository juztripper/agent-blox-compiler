//@ 1
function p():LuaTuple<[number,number]>{ return $tuple(1,2) } const t=p(); print(t[0],t[1]); const [a,b]=p(); print(a,b); print(p()[1]); const arr=[p()[0],...p()]; print(arr.size());

//@ 2
function p():LuaTuple<[number,number]>{ return $tuple(1,2) } const f=(...a:unknown[])=>a.size(); print(f(p()),f(...p()),f(p(),p()),f(0,...p()));

//@ 3
//= refused noTupleMacroOutsideReturn
function p(n:number):LuaTuple<[number,number]>{ return n>0? p(n-1): $tuple(1,2) } const [a,b]=p(3); print(a,b);

//@ 4
const p=():LuaTuple<[number,number?]>=>$tuple(1); const x=p(); print(x.size()); const c=true as boolean; const [q,w]=c?p():p(); print(q,w); const o={t:p()}; print(o.t[0]);

//@ 5
function p():LuaTuple<[number,number]>{ return $tuple(1,2) } const m=new Map<string,LuaTuple<[number,number]>>(); print(m.size()); let a=0,b=0; [a,b]=p(); print(a,b); for(const x of p()) print(x);

//@ 6
function p():LuaTuple<[number,number]>{ return $tuple(1,2) } const s=`${p()[0]}`; print(s, p()[0]+p()[1], p().size()); if(p()) print("yes"); const x = p() || undefined; print(x[1]);

//@ 7
//= refused noLuaTupleTypeArgument
async function f():Promise<LuaTuple<[number,number]>>{ return $tuple(1,2) } f().then(v=>print(v));

//@ 8
function p():LuaTuple<[number,number]>{ return $tuple(1,2) } async function f(){ const [a,b]=p(); return [a,b] as [number,number] } f().then(([a,b])=>print(a,b));

//@ 9
//= refused noTupleMacroOutsideReturn
function p(c:boolean):LuaTuple<[number,string]>{ return c?$tuple(1,"a"):$tuple(2,"b") } print(p(true)[1]);

//@ 10
const p=():LuaTuple<[number,number]>=>$tuple(1,2); const g=()=>p(); const [x,y]=g(); print(x,y); const h=(c:boolean)=>c?p():p(); const [q,w]=h(true); print(q,w); const o={p}; const [e,r]=o.p(); print(e,r);

//@ 11
const p=(n:number):LuaTuple<[boolean,number]>=>$tuple(true,n); let ok:boolean, v:number; [ok,v]=p(3); print(ok,v); const o={a:false,b:0}; [o.a,o.b]=p(4); print(o.a,o.b); for(const i of [1]){ const [,z]=p(i); print(z) } const [,n]=p(9); print(n); const {0:aa,1:bb}=p(8); print(aa,bb);

//@ 12
//= kept: the program asks for something that only Luau has
const it=()=>{ let n=0; return ():LuaTuple<[number?,string?]>=>{ n++; if(n>2) return $tuple(); return $tuple(n,"s"+n) } }; let c=0; for(const [a,b] of it() as unknown as IterableFunction<LuaTuple<[number,string]>>) print(a,b);

//@ generic any array
function tup<T extends Array<any>>(...values: T): LuaTuple<T> { return values as unknown as LuaTuple<T>; }
const x = tup(1, "x"); print(x[0], x[1]);

//@ generic any array declared
declare function tup<T extends Array<any>>(...values: T): LuaTuple<T>;
function f() { const x = tup(1, "x"); print(x[0], x[1]); }

//@ generic unknown array
function tup<T extends Array<unknown>>(...values: T): LuaTuple<T> { return values as unknown as LuaTuple<T>; }
const x = tup(1, "x"); print(x[0], x[1]);

//@ generic any destructured
function tup<T extends Array<any>>(...values: T): LuaTuple<T> { return values as unknown as LuaTuple<T>; }
const [a, b] = tup(1, "x"); print(a, b);

//@ generic any returned
function tup<T extends any[]>(...values: T): LuaTuple<T> { return values as unknown as LuaTuple<T>; }
function f(): LuaTuple<[number, string]> { return tup(1, "x"); }
print(...f());

//@ parameter array
function tup<T extends any[]>(values: T): LuaTuple<T> { return values as unknown as LuaTuple<T>; }
const x = tup([1, "x"]); print(x[0], x[1]);

//@ constraint callback
function tup<T extends Array<() => any>>(...values: T): LuaTuple<T> { return values as unknown as LuaTuple<T>; }
const x = tup(() => 1); print(x[0]());

//@ optional
declare const o: { f?: <T extends any[]>(...v: T) => LuaTuple<T> };
function f() { const x = o.f?.(1, 2); print(x); }

//@ undefined as never
//= own: `undefined` where a LuaTuple is expected is an empty one
//> nil nil
function f(): LuaTuple<[number, string]> { return undefined as never; }
const [a, b] = f(); print(a, b);

//@ undefined!
//= own: `undefined` where a LuaTuple is expected is an empty one
//> nil nil
function f(): LuaTuple<[number, string]> { return undefined!; }
const [a, b] = f(); print(a, b);

//@ undefined unknown tuple
//= own: `undefined` where a LuaTuple is expected is an empty one
//> nil nil
function f(): LuaTuple<[number, string]> { return undefined as unknown as LuaTuple<[number, string]>; }
const [a, b] = f(); print(a, b);

//@ arrow
//= own: `undefined` where a LuaTuple is expected is an empty one
//> nil nil
const f = (): LuaTuple<[number, string]> => undefined as never;
const [a, b] = f(); print(a, b);

//@ maybe never
//= own: `undefined` where a LuaTuple is expected is an empty one
//> nil nil
//> 1 x
declare const _G: { m?: LuaTuple<[number, string]> };
function f(m?: [number, string]): LuaTuple<[number, string]> { return m as never; }
{ const [a, b] = f(); print(a, b); } { const [a, b] = f([1, "x"]); print(a, b); }

//@ maybe bang
function f(m?: LuaTuple<[number, string]>): LuaTuple<[number, string]> { return m!; }
{ const [a, b] = f([1, "x"] as never); print(a, b); }

//@ conditional
//= own: `undefined` where a LuaTuple is expected is an empty one
//> 1 g
//> nil nil
function g(): LuaTuple<[number, string]> { return $tuple(1, "g"); }
function f(c: boolean): LuaTuple<[number, string]> { return c ? g() : (undefined as never); }
{ const [a, b] = f(true); print(a, b); } { const [a, b] = f(false); print(a, b); }

//@ any
//= own: `undefined` where a LuaTuple is expected is an empty one
//> 1 x
//> nil nil
function f(c: any): LuaTuple<[number, string]> { return c; }
{ const [a, b] = f([1, "x"]); print(a, b); } { const [a, b] = f(undefined); print(a, b); }

//@ never call
function die(): never { throw "dead"; }
function f(): LuaTuple<[number, string]> { return die(); }
print(pcall(f)[0]);

//@ never const
//= own: `undefined` where a LuaTuple is expected is an empty one
//> nil nil
const nothing = undefined as never;
function f(): LuaTuple<[number, string]> { return nothing; }
const [a, b] = f(); print(a, b);

//@ void call
//= own: `undefined` where a LuaTuple is expected is an empty one
//> v
//> nil nil
function v(): void { print("v"); }
function f(): LuaTuple<[number, string]> { return v() as never; }
const [a, b] = f(); print(a, b);

//@ mixed is refused
//= refused noMixedLuaTupleReturn, noTupleMacroOutsideReturn
function f(c: boolean): LuaTuple<[number, string]> | undefined { return c ? $tuple(1, "x") : undefined; }
print(f(true));

//@ mixed is refused 2
//= refused noMixedLuaTupleReturn
function f(c: boolean): LuaTuple<[number, string]> | undefined { if (c) return [1, "x"] as LuaTuple<[number, string]>; return undefined; }
print(f(true));

//@ callback contextual
//= kept: `undefined` where a LuaTuple is expected is an empty one
function f(cb: () => LuaTuple<[number, string]>) { const [a, b] = cb(); print(a, b); }
f(() => undefined as never); f(() => $tuple(1, "z"));

//@ generic T
function f<T extends unknown[]>(t: T): LuaTuple<T> { return t as never; }
print(...f([1, 2]));

//@ generic cast
function f<T extends unknown[]>(t: T): LuaTuple<T> { return t as LuaTuple<T>; }
print(...f([1, 2]));

//@ inferred mixed
//= refused noMixedLuaTupleReturn
function p(): LuaTuple<[number]> { return $tuple(1); }
function f(c: boolean) { if (c) return p(); return undefined; }
print(f(true));

//@ class method and generator
//= own: `undefined` where a LuaTuple is expected is an empty one
//> 1 5
class A { m(k?: [number]): LuaTuple<[number]> { return k as never; } }
print(select("#", ...new A().m()), ...new A().m([5]));

//@ evaluation once
//= own: `undefined` where a LuaTuple is expected is an empty one
//> nil 1
let n = 0; const g = () => { n++; return undefined as unknown; };
function f(): LuaTuple<[number]> { return g() as never; }
const [a] = f(); print(a, n);

//@ tuple outside of return
//= refused noTupleMacroOutsideReturn
function f(c: boolean): LuaTuple<[number, string]> { return c ? $tuple(1, "x") : $tuple(2, "y"); }
print(...f(true));

//@ tuple stored
//= refused noTupleMacroOutsideReturn
const x = $tuple(1, "x");
print(x);

//@ async in LuaTuple via coroutine
//= own: `undefined` where a LuaTuple is expected is an empty one
//> nil
//> 1 c
type P = LuaTuple<[number, string]>; const f = (x?: P): P => { let r: P | undefined = undefined; const c = coroutine.create(() => { r = x; }); coroutine.resume(c); return r as never; }; print(f()[0]); print(...f([1, "c"] as unknown as P));

//@ LuaTuple method overriding
//= own: `undefined` where a LuaTuple is expected is an empty one
//> nil
//> 1 a
type P = LuaTuple<[number, string]>; class A { g(): P { return $tuple(1, "a"); } } class B extends A { x?: P; g(): P { if (this.x) return super.g(); return this.x as never; } } const b = new B(); print(b.g()[0]); b.x = [1, "x"] as unknown as P; print(...b.g());

//@ opaque: tuple stored in closure typed void result
//= own: `undefined` where a LuaTuple is expected is an empty one
//> nil
type P = LuaTuple<[number, string]>; const defer = <T>(cb: () => T): T => cb(); const f = (): P => defer(() => undefined) as never; print(f()[0]);

//@ let assigned in closure, v!
type P = LuaTuple<[number, string]>;
function read(): P {
	let result: P | undefined;
	pcall(() => { result = [1, "a"] as unknown as P; });
	return result!;
}
print(...read());

//@ forEach
type P = LuaTuple<[number, string]>;
function first(list: P[]): P {
	let found: P | undefined;
	list.forEach((p) => { found = p; });
	return found!;
}
print(...first([[1, "a"] as unknown as P]));

//@ as P
type P = LuaTuple<[number, string]>;
function first(list: P[]): P {
	let found: P | undefined = undefined;
	list.forEach((p) => { found = p; });
	return found as unknown as P;
}
print(...first([[1, "a"] as unknown as P]));

//@ stays undefined
type P = LuaTuple<[number, string]>;
function first(list: P[]): P { let found: P | undefined; list.forEach((p) => { found = p; }); return found!; }
print(first([])[0]);

//@ void macro
//= own: `undefined` where a LuaTuple is expected is an empty one
//> nil 0
type P = LuaTuple<[number, string]>; const l = [1]; const f = (): P => l.clear() as never; print(f()[0], l.size());

//@ void macro as P
//= own: `undefined` where a LuaTuple is expected is an empty one
//> nil 0
type P = LuaTuple<[number, string]>; const l = [1]; const f = (): P => l.clear() as unknown as P; print(f()[0], l.size());

//@ and undefined
//= own: `undefined` where a LuaTuple is expected is an empty one
//> nil
type P = LuaTuple<[number, string]>; const f = (c: boolean): P => (c && undefined) as never; print(f(true)[0]);

//@ any refusal
//= own: `undefined` where a LuaTuple is expected is an empty one
//> nil
//> 1 b
type P = LuaTuple<[number, string]>; const o: { x: any } = { x: undefined }; const f = (): P => o.x as never; print(f()[0]); o.x = [1, "b"]; print(...f());

//@ any call never
type P = LuaTuple<[number, string]>; const h = { x: ((): unknown => [1, "z"]) }; const f = (): P => h.x() as never; print(...f());

//@ undefined-returning fn
//= own: `undefined` where a LuaTuple is expected is an empty one
//> nil
type P = LuaTuple<[number, string]>; const h = (): undefined => undefined; const f = (): P => h() as never; print(f()[0]);

//@ optional void method
//= own: `undefined` where a LuaTuple is expected is an empty one
//> nil
//> m
//> nil
type P = LuaTuple<[number, string]>; const o: { m?: () => void } = {}; const f = (): P => o.m?.() as never; print(f()[0]); o.m = () => { print("m"); }; print(f()[0]);

//@ user value and value local
//= own: `undefined` where a LuaTuple is expected is an empty one
//> 1 2
//> nil
type P = LuaTuple<[number, string]>; const h = (): unknown => undefined; const f = (): P => { const _value = 1, value = 2; print(_value, value); return h() as never; }; print(f()[0]);

//@ in async in generator nested arrow
//= own: `undefined` where a LuaTuple is expected is an empty one
//> none
//> x
type P = LuaTuple<[number, string]>; function* g() { const f = (x?: P): P => x as never; yield f()[0] ?? "none"; yield f([3, "x"] as unknown as P)[1]; } for (const v of g()) print(v);

//@ any stays any
//= own: `undefined` where a LuaTuple is expected is an empty one
//> nil
//> 1 u
type P = LuaTuple<[number, string]>; const f = (x: unknown): P => x as any; print(f(undefined)[0]); print(...f([1, "u"]));

//@ class getter static
//= own: `undefined` where a LuaTuple is expected is an empty one
//> nil
//> 1 s
type P = LuaTuple<[number, string]>; class A { static v?: P; static g(): P { return A.v as never; } } print(A.g()[0]); A.v = [1, "s"] as unknown as P; print(...A.g());

//@ exported let
//= own: `undefined` where a LuaTuple is expected is an empty one
//> nil
//> 1 e
type P = LuaTuple<[number, string]>; export let v: P | undefined; export const f = (): P => v as never; print(f()[0]); v = [1, "e"] as unknown as P; print(...f());

//@ the common search loop
type Hit = LuaTuple<[number, string]>;
function closest(list: Hit[]): Hit {
	let best: Hit | undefined = undefined;
	list.forEach((hit) => {
		best = hit;
	});
	return best!;
}
print(...closest([[1, "a"] as unknown as Hit]));

//@ assert then return
type Hit = LuaTuple<[number, string]>;
function closest(list: Hit[]): Hit {
	let best: Hit | undefined = undefined;
	list.forEach((hit) => { best = hit; });
	assert(best);
	return best;
}
print(...closest([[1, "a"] as unknown as Hit]));

//@ module state
type Hit = LuaTuple<[number, string]>;
let cache: Hit | undefined;
function fill() { cache = [1, "a"] as unknown as Hit; }
function get(): Hit { if (!cache) fill(); return cache!; }
print(...get());

//@ module state reset
type Hit = LuaTuple<[number, string]>;
let cache: Hit | undefined;
function fill() { cache = [1, "a"] as unknown as Hit; }
function refresh(): Hit { cache = undefined; fill(); return cache!; }
print(...refresh());

//@ field reset
type Hit = LuaTuple<[number, string]>;
class C { cache?: Hit; fill() { this.cache = [1, "a"] as unknown as Hit; } get(): Hit { if (this.cache === undefined) this.fill(); return this.cache!; } }
print(...new C().get());

//@ if undefined then fill
type Hit = LuaTuple<[number, string]>;
let cache: Hit | undefined;
function fill() { cache = [1, "a"] as unknown as Hit; }
function get(): Hit { if (cache === undefined) { fill(); return cache!; } return cache; }
print(...get());
print(...get());

//@ best as never
type Hit = LuaTuple<[number, string]>;
function closest(list: Hit[]): Hit {
	let best: Hit | undefined = undefined;
	list.forEach((hit) => { best = hit; });
	return best as never;
}
print(...closest([[1, "a"] as unknown as Hit]));

//@ cond branch
type Hit = LuaTuple<[number, string]>;
function closest(list: Hit[], c: boolean): Hit {
	let best: Hit | undefined = undefined;
	list.forEach((hit) => { best = hit; });
	return c ? (best as unknown as Hit) : (best as never);
}
print(...closest([[1, "a"] as unknown as Hit], true)); print(...closest([[1, "a"] as unknown as Hit], false));

//@ callback of void type that returns a table
type Hit = LuaTuple<[number, string]>;
const run = (cb: () => void): Hit => cb() as unknown as Hit;
print(...run(() => [1, "a"]));

//@ 70
//= refused noTupleMacroOutsideReturn
const f = (c: boolean): LuaTuple<[number, string]> => { return c ? $tuple(1, "x") : $tuple(2, "y"); }; print(...f(true));

//@ undefined as never 2
//= own: `undefined` where a LuaTuple is expected is an empty one
//> nil
//> 1
type P = LuaTuple<[number, string]>; const f = (): P => undefined as never; print(f()[0]); print(select("#", ...f()));

//@ undefined as unknown as P in block
//= own: `undefined` where a LuaTuple is expected is an empty one
//> nil
type P = LuaTuple<[number, string]>; function f(): P { return undefined as unknown as P; } print(f()[0]);

//@ overload
//= own: `undefined` where a LuaTuple is expected is an empty one
//> 1 a
//> nil
type P = LuaTuple<[number, string]>; function f(x: number): P; function f(x: string): P; function f(x: unknown): P { if (x === 1) return $tuple(1, "a"); return undefined as never; }
print(...f(1)); print(f("a")[0]);

//@ method
//= own: `undefined` where a LuaTuple is expected is an empty one
//> nil
//> 3 q
type P = LuaTuple<[number, string]>; class A { s?: P; g(): P { return this.s as never; } } const a = new A(); print(a.g()[0]); a.s = [3, "q"] as unknown as P; print(...a.g());

//@ private field any
//= refused noAny
type P = LuaTuple<[number, string]>; const o: any = {}; const f = (): P => o.x; print(f()[0]); o.x = [1, "b"]; print(...f());

//@ any call
//= refused noAny
type P = LuaTuple<[number, string]>; const h: any = () => undefined; const f = (): P => h(); print(f()[0]);

//@ any call array
//= refused noAny
type P = LuaTuple<[number, string]>; const h: any = () => [1, "z"]; const f = (): P => h(); print(...f());

//@ generic
//= own: `undefined` where a LuaTuple is expected is an empty one
//> 1 2
//> nil
function f<T extends unknown[]>(x?: T): LuaTuple<T> { return x as never; } print(...f([1, 2])); print(f()[0]);

//@ generic T value
function f<T extends unknown[]>(x: T): LuaTuple<T> { return x as unknown as LuaTuple<T>; } print(...f([1, 2]));

//@ optional chain
//= own: `undefined` where a LuaTuple is expected is an empty one
//> nil
//> 1 k
type P = LuaTuple<[number, string]>; const o: { g?: () => P } = {}; const f = (): P => o.g?.() as never; print(f()[0]); o.g = () => $tuple(1, "k"); print(...f());

//@ stored tuple
type P = LuaTuple<[number, string]>; const g = (): P => $tuple(1, "k"); const f = (): P => { const s = g(); return s; }; print(...f());

//@ stored map get
type P = LuaTuple<[number, string]>; const m = new Map<string, P>(); m.set("a", [1, "m"] as unknown as P); const f = (k: string): P => m.get(k)!; print(...f("a"));

//@ map get as never
//= own: `undefined` where a LuaTuple is expected is an empty one
//> 1 m
//> nil
type P = LuaTuple<[number, string]>; const m = new Map<string, P>(); m.set("a", [1, "m"] as unknown as P); const f = (k: string): P => m.get(k) as never; print(...f("a")); print(f("b")[0]);

//@ ternary tuple calls
type P = LuaTuple<[number, string]>; const g = (n: number): P => $tuple(n, "k"); const f = (c: boolean): P => (c ? g(1) : g(2)); print(...f(true)); print(...f(false));

//@ and
//= own: `undefined` where a LuaTuple is expected is an empty one
//> nil
//> 1 k
type P = LuaTuple<[number, string]>; const g = (n: number): P => $tuple(n, "k"); const f = (c: P | undefined): P => (c && g(1)) as never; print(f(undefined)[0]); print(...f([1] as never));

//@ ??
type P = LuaTuple<[number, string]>; const g = (n: number): P => $tuple(n, "k"); const f = (c?: P): P => c ?? g(4); print(...f()); print(...f([1, "r"] as unknown as P));

//@ loop & maybe
type P = LuaTuple<[number, string]>; const f = (l: Array<P>): P => { let i = 0; while (true) { i++; return l[i] as never; } }; print(f([])[0]);

//@ side effect once
//= refused noMixedLuaTupleReturn
type P = LuaTuple<[number, string]>; let n = 0; const h = (): P | undefined => { n++; return n > 1 ? ([n, "s"] as unknown as P) : undefined; }; const f = (): P => h() as never; print(f()[0]); print(...f()); print(n);

//@ comma
//= own: `undefined` where a LuaTuple is expected is an empty one
//> nil 1
type P = LuaTuple<[number, string]>; let n = 0; const f = (): P => (n++, undefined as never); print(f()[0], n);

//@ postfix, element access
type P = LuaTuple<[number, string]>; const l: P[] = [[1, "x"] as unknown as P]; let i = 0; const f = (): P => l[i++] as never; print(...f()); print(f()[0]); print(i);

//@ async returning tuple
//= refused noLuaTupleTypeArgument
async function f(): Promise<LuaTuple<[number, string]>> { return undefined as never; } f().then(v => print(v));

//@ generator return
type P = LuaTuple<[number, string]>; function* g(): Generator<number, P> { yield 1; return undefined as never; } const it = g(); it.next(); print(it.next().value);

//@ no-union return type undefined
//= refused noMixedLuaTupleReturn
type P = LuaTuple<[number, string]>; const f = (c: boolean): P | undefined => { if (c) return $tuple(1, "z"); return undefined; }; print(f(false) === undefined);

//@ union return stored
//= refused noMixedLuaTupleReturn
type P = LuaTuple<[number, string]>; const f = (c?: P): P | undefined => c; print(f() === undefined);

//@ union no undefined
//= own: `undefined` where a LuaTuple is expected is an empty one
//> nil
type P = LuaTuple<[number]> | LuaTuple<[number, string]>; const f = (c: boolean): P => { if (c) return $tuple(1, "z"); return undefined as never; }; print(f(false)[0]);

//@ error in return
type P = LuaTuple<[number, string]>; const f = (): P => error("x"); print(pcall(f)[0]);

//@ throw helper never
type P = LuaTuple<[number, string]>; function fail(): never { throw "q"; } const f = (): P => { return fail(); }; print(pcall(f)[0]);

//@ callback param
//= kept: `undefined` where a LuaTuple is expected is an empty one
type P = LuaTuple<[number, string]>; function run(cb: () => P) { const [a, b] = cb(); print(a, b); } run(() => undefined as never); run(() => $tuple(1, "b")); run(function () { return undefined as never; });

//@ iterator
//= refused noTupleMacroOutsideReturn
let i = 0; const it = (() => { i++; return i < 3 ? $tuple(i, "a") : undefined as never; }) as IterableFunction<LuaTuple<[number, string]>>; for (const [a, b] of it) print(a, b);

//@ iterator block
//= own: `undefined` where a LuaTuple is expected is an empty one
//> 1 a
//> 2 a
let i = 0; const it = ((): LuaTuple<[number, string]> => { i++; if (i < 3) return $tuple(i, "a"); return undefined as never; }) as IterableFunction<LuaTuple<[number, string]>>; for (const [a, b] of it) print(a, b);

//@ void call as unknown as P
//= own: `undefined` where a LuaTuple is expected is an empty one
//> h
//> nil
type P = LuaTuple<[number, string]>; const h = () => { print("h"); }; const f = (): P => h() as unknown as P; print(f()[0]);

//@ void typed but returns tuple
//= kept: a function of type `void` gives no tuple
type P = LuaTuple<[number, string]>; const h: () => void = () => $tuple(7, "v"); const f = (): P => h() as never; print(...f());

//@ void typed but returns stored table
type P = LuaTuple<[number, string]>; const h: () => void = () => [7, "v"]; const f = (): P => h() as unknown as P; print(...f());

//@ undefined stored cast table (lying variable)
type P = LuaTuple<[number, string]>; let v: undefined; const set = () => { v = [1, "l"] as never; }; set(); const f = (): P => v as never; print(...f());

//@ narrowing by control flow
type P = LuaTuple<[number, string]>; let v: P | undefined = undefined; const set = () => { v = [1, "l"] as unknown as P; }; const f = (): P => { v = undefined; set(); return v as unknown as P; }; print(...f());

//@ never call returning table by generic
type P = LuaTuple<[number, string]>; function get<T>(x: unknown): T { return x as T; } const f = (): P => get<never>([1, "g"]); print(...f());

//@ never fn returning table
type P = LuaTuple<[number, string]>; const h = (): never => [1, "g"] as never; const f = (): P => h(); print(...f());

//@ never variable table
type P = LuaTuple<[number, string]>; const h = [1, "g"] as never; const f = (): P => h; print(...f());

//@ literal as never
type P = LuaTuple<[number, string]>; const f = (): P => [1, "g"] as never; print(...f());

//@ literal as unknown as P
type P = LuaTuple<[number, string]>; const f = (): P => [1, "g"] as unknown as P; print(...f());

//@ unknown param
type P = LuaTuple<[number, string]>; const f = (x: unknown): P => x as P; print(...f([1, "g"]));

//@ await in async inner
//= own: `undefined` where a LuaTuple is expected is an empty one
//> nil
type P = LuaTuple<[number, string]>; const f = (): P => { const a = async () => undefined; a(); return undefined as never; }; print(f()[0]);

//@ false any
//= own: `undefined` where a LuaTuple is expected is an empty one
//> nil
//> 1 g
type P = LuaTuple<[number, string]>; const f = (x: P | false): P => (x || undefined) as never; print(f(false)[0]); print(...f([1, "g"] as unknown as P));

//@ satisfies/nonnull mix
//= own: `undefined` where a LuaTuple is expected is an empty one
//> nil
//> 1 g
type P = LuaTuple<[number, string]>; const f = (x?: P): P => (x satisfies P | undefined)! as never; print(f()[0]); print(...f([1, "g"] as unknown as P));

//@ nested ternary with paren
//= own: `undefined` where a LuaTuple is expected is an empty one
//> 1 z
//> nil
//> 1 z
type P = LuaTuple<[number, string]>; const g = (): P => $tuple(1, "z"); const f = (n: number): P => n === 1 ? g() : (n === 2 ? (undefined as never) : g()); print(...f(1)); print(f(2)[0]); print(...f(3));

//@ single LuaTuple
//= refused noTupleMacroOutsideReturn
const f = (x: boolean): LuaTuple<[number?]> => x ? $tuple(1) : $tuple(); print(...f(true));

//@ rest any[]
//= own: `undefined` where a LuaTuple is expected is an empty one
//> 1 2
//> 1
const f = (x?: unknown[]): LuaTuple<unknown[]> => x as never; print(...f([1, 2])); print(select("#", ...f()));

//@ captured value changed
//= own: `undefined` where a LuaTuple is expected is an empty one
//> nil
//> 4 s
type P = LuaTuple<[number, string]>; let s: P | undefined; const f = (): P => s as never; print(f()[0]); s = [4, "s"] as unknown as P; print(...f());

//@ user name value
//= refused noMixedLuaTupleReturn
type P = LuaTuple<[number, string]>; const _value = 3; const h = (): P | undefined => undefined; const f = (): P => h() as never; print(f()[0], _value);

//@ empty return
//= own: `undefined` where a LuaTuple is expected is an empty one
//> nil
const f = (c: boolean): LuaTuple<[number?]> => { if (c) return $tuple(1); return undefined as never; }; print(f(false)[0]);

//@ property getter in object method
//= own: `undefined` where a LuaTuple is expected is an empty one
//> nil
type P = LuaTuple<[number, string]>; const o = { s: undefined as P | undefined, g(): P { return this.s as never; } }; print(o.g()[0]);

//@ pcall
const f = (): LuaTuple<[boolean, string]> => pcall(() => "x") as never; print(...f());

//@ string.find like
const f = (): LuaTuple<[number?, number?]> => "abc".find("b") as never; print(f()[0]);

//@ lua tuple call result map
//= refused noLuaTupleTypeArgument
const p = (x: number) => $tuple(x, x * 2); const r = [1, 2].map((x) => p(x)); print(r.size(), r[1][1]);

//@ lua tuple result forEach
const p = (x: number) => $tuple(x, x * 2); [1, 2].forEach((x) => p(x)); [1, 2].forEach((x) => { const [a, b] = p(x); print(a, b); });

//@ lua tuple literal
//= refused noLuaTupleTypeArgument
const r = [1, 2].map((x) => $tuple(x, x * 2)); print(r.size());

//@ tuple single
//= refused noLuaTupleTypeArgument
const r = [1, 2].map((x) => $tuple(x)); print(r.size());

//@ tuple index in filter
const p = (x: number) => $tuple(x > 1, x * 2); print([1, 2].filter((x) => p(x)[0]).size());

//@ spread tuple call
const p = () => $tuple(1, 2); const a = [...p()]; const b = [...p(), 3]; print(a.size(), b.join());

//@ hole: tuple decl
const p = () => $tuple(1, 2, 3); const [, b] = p(); const [a, , c] = p(); print(a, b, c); const [, , z] = p(); print(z);

//@ hole: assign
const p = () => $tuple(1, 2, 3); let a = 0, b = 0; [, a] = p(); [b, , a] = p(); print(a, b); [, , b] = p(); print(b);

//@ hole: object target
const p = () => $tuple(1, 2, 3); const o = { a: 0, b: 0 }; [, o.a] = p(); [o.b, , o.a] = p(); print(o.a, o.b);

//@ hole: default
const p = () => $tuple(1, undefined as number | undefined, 3); const [, b = 8, c] = p(); let q = 0; [, q = 9] = p(); print(b, c, q);

//@ hole: with user
const _ = 4; const p = () => $tuple(1, 2, 3); const [, b] = p(); print(_, b); let c = 0; [, c] = p(); print(_, c);

//@ hole: user let
let _ = 4; const p = () => $tuple(1, 2, 3); const [, b] = p(); [, _] = p(); [_] = p(); print(_, b);

//@ hole: param
const f = ([, b]: [number, number], [, , c]: number[]) => b + c; print(f([1, 2], [1, 2, 3])); const g = ([, b]: LuaTuple<[number, number]>) => b;

//@ hole: nested
const p = () => $tuple([1, 2] as [number, number], 3); const [[, a], b] = p(); print(a, b); let q = 0; [[, q]] = p(); print(q);

//@ hole: spread
const p = () => $tuple(1, 2, 3); const [, ...r] = p(); print(r.join()); let s: number[] = []; [, ...s] = p(); print(s.join());

//@ hole: all holes
let n = 0; const p = () => { n++; return $tuple(1, 2, 3); }; const [,] = p(); [,] = p(); const [] = p(); print(n);

//@ hole: assign value used
const p = () => $tuple(1, 2, 3); let a = 0; const r = ([, a] = p()); print(a, r.size());

//@ hole: closures capture
const p = () => $tuple(1, 2, 3); let a = 0; const f = () => a; [, a] = p(); print(f()); { const [, x] = p(); const g = () => x; print(g()); }

//@ tuple receiver
const p = () => $tuple(1, 2, 3); print([...p()].map((x) => x + 1).join(), p().map((x) => x * 2).join(), p().some((x) => x > 2));

//@ iter metatable list
//= kept: the program asks for something that only Luau has
const l = setmetatable([1, 2], { __iter: () => $tuple(next, { [5]: 9 }) } as never) as unknown as number[]; print(l.map((x) => x).size());

//@ tuple unused logical
const log: string[] = [];
function both(n: number): LuaTuple<[boolean, number]> {
	log.push(`b${n}`);
	return $tuple(n > 0, n);
}
both(1)[0] && both(2);
both(0)[0] || both(3);
both(4), both(5);
const [ok, v] = both(6);
ok && v > 5 && both(7);
print(log.join(","));

//@ spread tuple push
//= allowed: `push` and `unshift` take spreads anywhere
function trio(): LuaTuple<[number, number, number]> {
	return $tuple(1, 2, 3);
}
const list: number[] = [];
list.push(...trio());
list.unshift(...trio(), 0);
print(list.join(","), [...trio()].size(), [0, ...trio(), 4].join(","), [...trio(), ...list].join(","));

//@ rest tuple return
function two(...a: [number, string]): LuaTuple<[number, string]> { return $tuple(...a); }
function pass(...a: [number, string]) { return two(...a); }
const [p, q] = pass(1, "s"); print(p, q);

//@ generics rest tuple
function many<T extends number[]>(first: number, ...ids: T) { const f = (...x: number[]) => $tuple(...x); const [a, b] = f(first, ...ids); return `${a}${b}`; } print(many(1, 2, 3));

//@ generic rest
//= kept: a LuaTuple of a generic type only gives its first value
interface World { get<T>(e: number, c: T): T | undefined; get<A, B>(e: number, a: A, b: B): LuaTuple<[A | undefined, B | undefined]>; } const world = { get: (e: number, ...c: number[]) => $tuple(...c) } as unknown as { get<T extends number[]>(e: number, ...c: T): LuaTuple<T> }; function many<T extends number[]>(e: number, ...ids: T) { const t = world.get(e, ...ids); return t; } print(many(1, 5, 6)[1]);

//@ generic direct
declare const world: { get<T extends number[]>(e: number, ...c: T): LuaTuple<T> }; function many<T extends number[]>(e: number, ...ids: T) { const t = world.get(e, ...ids); return t; } print(many(1, 5, 6)[1]);

//@ concrete
declare const world: { get<T extends number[]>(e: number, ...c: T): LuaTuple<T> }; function two(e: number, a: number, b: number) { const t = world.get(e, a, b); return t; } print(two(1, 5, 6)[1]); const [x, y] = two(1, 2, 3); print(x, y);

//@ generic return
declare const world: { get<T extends number[]>(e: number, ...c: T): LuaTuple<T> }; function many<T extends number[]>(e: number, ...ids: T) { return world.get(e, ...ids); } print(many(1, 5, 6)[1]);

//@ generic index
declare const world: { get<T extends number[]>(e: number, ...c: T): LuaTuple<T> }; function many<T extends number[]>(e: number, ...ids: T) { return world.get(e, ...ids)[1]; } print(many(1, 5, 6));

//@ jecs like
type Flat<T extends unknown[]> = T extends [infer U] ? U : LuaTuple<T>; declare const world: { get<T extends [number] | [number, number]>(e: number, ...c: T): Flat<T> }; function many<T extends [number] | [number, number]>(e: number, ...ids: T) { const t = world.get(e, ...ids); return t; } print(many !== undefined);

//@ jecs like plain
//= allowed: typings of Luau code may return one value or several
type Flat<T extends unknown[]> = T extends [infer U] ? U : LuaTuple<T>; declare const world: { get<T extends [number] | [number, number]>(e: number, ...c: T): Flat<T> }; function plain(e: number) { const [a, b] = world.get(e, 1, 2); const c = world.get(e, 1); return a + b + c; } print(plain !== undefined);

//@ open conditional
//= refused noLuaTupleTypeArgument
type Id<T = unknown> = { readonly __T: T };
type InferAll<T extends Id[]> = { [K in keyof T]: T[K] extends Id<infer V> ? V | undefined : never };
type FlattenTuple<T extends unknown[]> = T extends [infer U] ? U : LuaTuple<T>;
interface World {
	get<T extends Id[]>(entity: number, ...components: T): FlattenTuple<InferAll<T>>;
}
declare const world: World;
declare const A: Id<number>, B: Id<string>;
export function many<T extends Id[]>(entity: number, ...ids: T) {
	const t = world.get(entity, ...ids);
	return t;
}
export function one<T extends Id>(entity: number, id: T) {
	return world.get(entity, id);
}
const [a, b] = world.get(1, A, B);
const c = world.get(1, A);
print(a, b, c);

//@ lua tuple return
function* g() { yield 1; } function f(): LuaTuple<[number, string]> { for (const x of g()) return $tuple(x, "a"); return $tuple(0, "b"); } const [a, b] = f(); print(a, b);

//@ iterable function tuple
//= refused noTupleMacroOutsideReturn
function it() { let i = 0; return (() => { i += 1; return (i < 4 ? $tuple(i, i * 2) : undefined) as LuaTuple<[number, number]>; }) as unknown as IterableFunction<LuaTuple<[number, number]>>; }
function* a() { yield* it(); } for (const [p, q] of a()) print(p, q);

//@ tuple call
declare function pcall2(): void; const g = (): LuaTuple<[number, number]> => $tuple(1, 2); const c = 1 as number; c === 1 && g(); c === 1 ? g() : g(); print("ok");

//@ tuple captured
//= own: `undefined` where a LuaTuple is expected is an empty one
//> none 12 1 2
const t = first();
const [a, b] = pair();
print(t, first(), a, b);
function pair(): LuaTuple<[number, number]> { return $tuple(1, 2) }
function first() { return a === undefined ? "none" : `${a}${b}` }

//@ tuple in statement
const t = (): LuaTuple<[number, string]> => $tuple(1, "a"); const b = true as boolean; b && t(); b || t(); const [x] = t(); print(x); b ? t() : undefined;
