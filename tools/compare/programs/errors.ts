//@ 1
function f(){ try { return 1 } finally { print("fin") } } print(f());

//@ 2
function f(){ for(let i=0;i<3;i++){ try { if(i===1) continue; if(i===2) break; print("b",i) } finally { print("f",i) } print("after",i) } return "end" } print(f());

//@ 3
function f(){ try { throw "x" } catch(e) { return "c" } finally { return "f" } } print(f());

//@ 4
function f(){ try { try { throw "x" } finally { print("inner") } } catch(e) { print("caught") } } f();

//@ 5
//= fixed: `continue` in a `switch` continues the loop
function f(){ let i=0; while(true){ try { switch(i++){ case 0: continue; case 1: break; case 2: return "r" } print("after",i) } finally { print("fin",i) } } } print(f());

//@ 6
function f(){ let i=0; while(i<4){ switch(i){ case 1: try { i++; continue } finally {print("fin")} case 3: try { break } finally {print("fin3")} } print("i",i); i++ } } f();

//@ 7
class E2 { constructor(public m: string){} } try { try { throw new E2("a") } catch(e) { print((e as E2).m); throw new E2("b") } finally { print("fin") } } catch(e) { print((e as E2).m) }

//@ 8
function f():number|undefined{ try { return undefined } finally { print("x") } } print(f());

//@ 9
function f(){ const fs:Array<()=>number>=[]; for(let i=0;i<3;i++){ try { fs.push(()=>i); if(i===0){i++; continue} } finally { print("fin",i) } print("post",i) } return fs } for(const g of f()) print(g());

//@ 10
let r=0; function f(){ try { return r } finally { r=5 } } print(f(),r);

//@ 11
function f(){ try { return 1 } catch(e) { return 2 } } function g(){ while(true){ try { break } catch(e){ return 3 } } return 4 } print(f(),g());

//@ 12
function f(){ do { try { continue } finally { print("f") } } while(false); print("done") } f();

//@ 13
//= allowed: names that Luau reserves or can't have are renamed
const pcall=0,select=0,type=0,typeof_=0,bit32=0; function f(...a:number[]){return a.size()} print(f(1,2), 5|2, typeIs(5,"number"), pcall,select,type,typeof_,bit32);

//@ 14
//= fixed: a thrown value arrives as it was, without a position for each time that it passes on
function f(){ try { throw "x" } finally {} } function g(){ try { f() } finally {} } try { g() } catch(e) { print(e) }

//@ 15
//= fixed: a thrown value arrives as it was, without a position for each time that it passes on
try { try { throw "x" } catch(e) { throw e } } catch(e) { print(e) }

//@ 16
function p(c:boolean):LuaTuple<[number,number?]>{ try { if(c) return $tuple(1); return $tuple(1,2) } catch { return $tuple(3) } finally { print("f") } } const [a,b]=p(true); print(a,b); const [c,d]=p(false); print(c,d);

//@ 17
function f(){ try { const g=()=>{ return 5 }; for(const x of [1,2]){ if(x===2) break; continue } switch(1 as number){ case 1: break } return g() } finally {} } print(f());

//@ 18
try { throw {message:"m"} } catch(e){ const {message}=e as {message:string}; print(message) }

//@ 19
function f(){ for(const x of [1,2,3]){ try { for(const y of [1,2]){ try { if(y===2) return x*10; continue } finally { print("in",x,y) } } } finally { print("out",x) } } return 0 } print(f());

//@ 20
function f(){ for(const x of [1,2,3]){ try { try { if(x===1) continue; if(x===3) break; print("body",x) } catch(e){} print("mid",x) } finally { print("fin",x) } print("tail",x) } } f();

//@ 21
function f(){ let r=0; try { r=1; throw "a" } catch { r=2; return r } finally { r=3; print(r) } } print(f());

//@ 22
function f(){ try { throw "a" } catch(e) { try { throw "b" } catch(e2) { return "nested" } } } print(f()); function g(){ try { return } finally { print("fin") } } print(g()); function h(){ try { } finally { return 5 } } print(h());

//@ 23
class A{ v=1; m(){ try { return this.v } finally { this.v=2 } } } const a=new A(); print(a.m(),a.v); const o={v:3,m(){ try{ throw 1 }catch{ return this.v } }}; print(o.m());

//@ 24
const r=(()=>{ try { return [1,undefined,3] as const } catch { return undefined } })(); print(r![2]);

//@ 25
class A{ x; constructor(){ try { this.x=1; throw 0 } catch { this.x=2 } } } print(new A().x); class B{ constructor(n:number){ try { if(n) return; } finally { print("cf") } print("not") } } new B(1);

//@ 26
function f(){ while(true){ try { break } finally { print("a") } } do { try { break } finally { print("b") } } while(true); for(let i=0;i<3;i++){ try { if(i<2) continue; } finally { print("c",i) } } return "z" } print(f());

//@ 27
//= fixed: `continue` in a `switch` continues the loop
function f(){ for(let i=0;i<3;i++){ switch(i){ case 0: try { continue } finally { print("x") } case 1: try { break } finally { print("y") } default: try { return "ret" } finally { print("w") } } print("post",i) } } print(f());

//@ 28
//= fixed: `continue` in a `do … while` whose condition needs statements
let c=0; do { try { c++; if(c<3) continue } finally { print("t",c) } } while(c<3&&c++>=0); print(c);

//@ 29
let e1: unknown; try { try { throw {a:1} } finally { print("f") } } catch(e){ e1=e } print((e1 as {a:number}).a); try { [1,2].forEach(x=>{ throw {x} }) } catch(e){ print((e as {x:number}).x) }

//@ 30
//= fixed: a thrown value arrives as it was, without a position for each time that it passes on
try { throw 1 } catch(error){ print(error) } try { throw {a:2} } catch(table){ print([1].join()) }

//@ 31
//= allowed: names that Luau reserves or can't have are renamed
const f=(select:number,pcall:number,unpack:number)=>select; print(f(1,2,3)); const h=(...[a,b]:[number,number])=>{ return a+b }; print(h(1,2)); function tostring2(tostring:number){ return `${tostring}`+1 } print(tostring2(1));

//@ 32
//= fixed: a thrown value arrives as it was, without a position for each time that it passes on
try { throw {a:1} } catch(error){ try { throw error } catch(e){ print(typeIs(e,"string")) } }

//@ 33
//= allowed: names that Luau reserves or can't have are renamed
try { throw {a:1} } catch(end){ print(1) }

//@ 34
//= fixed: a thrown value arrives as it was, without a position for each time that it passes on
try { throw 5 } catch(e){ print(typeIs(e,"number"), e) } try { throw true } catch(e){ print(e) } try { throw undefined } catch(e){ print(e) }

//@ 35
//= allowed: names that Luau reserves or can't have are renamed
let q=0; try { throw {x:1} } catch(e){ const err=e; for(const error of [err]){ q++ } } print(q);

//@ 36
try { throw {x:1} } catch(game){ print(game) }

//@ 37
//= fixed: a thrown value arrives as it was, without a position for each time that it passes on
try { try { throw {code:1} } catch(error){ print("log"); throw error } } catch(e){ print((e as {code:number}).code) }

//@ 38
const e=(x:number)=>{ if(x>1){ throw {m:x} } else return x }; print(e(1)); const u=((x:number):number|never=>{ throw {q:1} }); try{ u(1) }catch{ print("c") }

//@ 39
//= refused noPrecedingSpreadElement
function f(): LuaTuple<[number]> { try { throw 1; } catch (error) { print(error !== undefined); } return undefined as never; }
const g = () => { try { return () => 1; } finally { } };
print(...f(), g()());

//@ arrow in try
//= fixed: a function that `try`, `catch` or `finally` returns is returned
function f() { try { return () => 1; } catch (e) { return undefined; } }
print(f()!());

//@ arrow in catch
//= fixed: a function that `try`, `catch` or `finally` returns is returned
function f(): () => number { try { throw "x"; } catch (e) { return () => 2; } }
print(f()());

//@ arrow in finally
//= fixed: a function that `try`, `catch` or `finally` returns is returned
function f() { try { print("t"); } finally { return () => 3; } }
print(f()());

//@ fn expr with finally
//= fixed: a function that `try`, `catch` or `finally` returns is returned
function f() { try { return function () { return 4; }; } finally { print("fin"); } }
print(f()());

//@ nested try
//= fixed: a function that `try`, `catch` or `finally` returns is returned
function f() { try { try { return () => 5; } finally { print("a"); } } catch { return () => 0; } }
print(f()());

//@ try in arrow in try
//= fixed: a function that `try`, `catch` or `finally` returns is returned
function f() { try { return () => { try { return 6; } catch { return 0; } }; } catch { return () => 0; } }
print(f()());

//@ arrow expression body function
//= fixed: a function that `try`, `catch` or `finally` returns is returned
function f() { try { return () => () => 7; } catch { return () => () => 0; } }
print(f()()());

//@ paren
function f() { try { return (() => 8); } catch { return () => 0; } }
print(f()());

//@ in loop
//= fixed: a function that `try`, `catch` or `finally` returns is returned
function f() { for (const x of [1, 2]) { try { if (x === 2) return () => x; } catch { break; } } return () => 0; }
print(f()());

//@ in try
//= own: `undefined` where a LuaTuple is expected is an empty one
//> nil nil
function f(): LuaTuple<[number, string]> { try { return undefined as never; } catch { return $tuple(1, "c"); } }
const [a, b] = f(); print(a, b);

//@ 50
//= own: `undefined` where a LuaTuple is expected is an empty one
//> true
//> 1 nil
function f(): LuaTuple<[number]> { try { throw 1; } catch (error) { print(error !== undefined); } return undefined as never; }
const g = () => { try { return () => 1; } finally { } };
print(g()(), ...f());

//@ catch error in class method with this
//= fixed: a function that `try`, `catch` or `finally` returns is returned
class A { n = 2; run() { try { throw { k: 1 }; } catch (error) { return () => { try { return () => [this.n, (error as { k: number }).k]; } finally { this.n++; } }; } } } const r = new A().run()!()(); print(r[0], r[1]);

//@ finally inside catch in loop returning fn
//= fixed: a function that `try`, `catch` or `finally` returns is returned
const f = () => { for (let i = 0; i < 3; i++) { try { throw { i }; } catch (error) { if (i === 1) return () => (error as { i: number }).i; } finally { print("f", i); } } return undefined; }; print(f()!());

//@ same name var type and typeof
try { throw { a: 1 }; } catch (error) { type E = typeof error; const e: E = error; print((e as { a: number }).a); }

//@ delete & element access
//= fixed: a thrown value arrives as it was, without a position for each time that it passes on
try { throw { a: 1, b: 2 }; } catch (table) { const t = table as { a?: number; b: number }; delete t.a; print(t.a, t.b, [1, 2].map((x) => x + t.b).join()); }

//@ destructure from error
try { throw { a: 1, b: [2, 3] }; } catch (error) { const { a, b: [c, ...d] } = error as { a: number; b: number[] }; print(a, c, d.size()); }

//@ enum & const in catch exported
export enum K { A = 1 } export function q() { try { throw { k: K.A }; } catch (script) { return (script as { k: K }).k; } } print(q());

//@ logical assign to error
try { throw { a: 1 }; } catch (error) { error ??= 5; (error as { a: number }).a += 2; print((error as { a: number }).a); }

//@ catch var spread in array/call
try { throw [1, 2, 3]; } catch (select) { print(...(select as number[])); print(math.max(...(select as number[]))); }

//@ nested catch same reserved, inner rethrow outer
//= fixed: a thrown value arrives as it was, without a position for each time that it passes on
try { try { throw { v: 1 }; } catch (error) { try { throw { v: 2 }; } catch (error) { throw error; } finally { print((error as { v: number }).v); } } } catch (error) { print((error as { v: number }).v); }

//@ return fn returning tuple in try
//= fixed: a function that `try`, `catch` or `finally` returns is returned
type P = LuaTuple<[number, string]>; const f = () => { try { return (): P => $tuple(1, "a"); } catch { return (): P => undefined as never; } }; print(...f()());

//@ return in finally undefined tuple overriding
//= own: `undefined` where a LuaTuple is expected is an empty one
//> nil
type P = LuaTuple<[number, string]>; const f = (): P => { try { return $tuple(1, "a"); } finally { return undefined as never; } }; print(f()[0]);

//@ continue in catch in for of map
for (const [k, v] of new Map([["a", 1]])) { try { throw { k, v }; } catch (error) { const { k: a, v: b } = error as { k: string; v: number }; print(a, b); continue; } }

//@ switch in catch
//= fixed: a thrown value arrives as it was, without a position for each time that it passes on
try { throw 2; } catch (error) { switch (error) { case 2: print("two"); break; default: print("d", error); } }

//@ in try 2
type P = LuaTuple<[number, string]>;
function first(list: P[]): P {
	let found: P | undefined;
	try { list.forEach((p) => { found = p; }); return found!; } finally { print("f"); }
}
print(...first([[1, "a"] as unknown as P]));

//@ this-typed Maybe in catch(error)
type P = LuaTuple<[number, unknown]>; const f = (): P => { try { throw { a: 5 }; } catch (error) { return [1, (error as { a: number }).a] as never; } }; print(...f());

//@ maybe catch, rethrow
type P = LuaTuple<[number, unknown]>; const f = (x?: P): P => { try { throw 1; } catch (error) { if (!x) throw "no"; return x as never; } }; print(...f([1, 2] as unknown as P));

//@ while in try maybe break
//= own: `undefined` where a LuaTuple is expected is an empty one
//> 1
//> 2
//> nil
//> 1
//> 2
//> 1 2
type P = LuaTuple<[number, unknown]>; const f = (x?: P): P => { for (const i of [1, 2]) { try { if (i === 1) continue; return x as never; } finally { print(i); } } return $tuple(0, 0); }; print(f()[0]); print(...f([1, 2] as unknown as P));

//@ undefined || etc in reserved loops
//= own: `undefined` where a LuaTuple is expected is an empty one
//> 1 a
//> 9 c
//> nil
type Hit = LuaTuple<[number, string]>;
function f(cb: () => void): Hit { try { return cb() as never; } catch (error) { return $tuple(9, "c"); } }
print(...f(() => [1, "a"])); print(...f(() => { throw "x"; })); print(f(() => {})[0]);

//@ parenthesized
const f = () => { try { return (() => 1); } catch { return undefined; } }; print(f()!());

//@ as
const f = () => { try { return (() => 1) as () => number; } finally { print("f"); } }; print(f()());

//@ finally overrides fn
//= fixed: a function that `try`, `catch` or `finally` returns is returned
const f = () => { try { return () => 1; } finally { return () => 2; } }; print(f()());

//@ method
//= fixed: a function that `try`, `catch` or `finally` returns is returned
class A { x = 4; m() { try { return () => this.x; } catch { return undefined; } } } print(new A().m()!());

//@ constructor-ish/getter object
//= fixed: a function that `try`, `catch` or `finally` returns is returned
const o = { m() { try { return function () { return 5; }; } catch { return undefined; } } }; print(o.m()!());

//@ class returned
const f = () => { try { return class { x = 1; }; } catch { return undefined; } }; print(new (f()!)().x);

//@ object with fn
const f = () => { try { return { a: () => 1 }; } catch { return undefined; } }; print(f()!.a());

//@ named fn expression recursion
//= refused noFunctionExpressionName
const f = () => { try { return function fac(n: number): number { return n <= 1 ? 1 : n * fac(n - 1); }; } catch { return undefined; } }; print(f()!(5));

//@ in switch in try in loop
//= fixed: a function that `try`, `catch` or `finally` returns is returned
const f = () => { for (const i of [1, 2]) { try { switch (i) { case 2: return () => i; default: break; } } finally { print("f", i); } } return () => 0; }; print(f()());

//@ nested try in fn returned in fn in try
//= fixed: a function that `try`, `catch` or `finally` returns is returned
const f = () => { try { return () => { try { throw 1; } catch (error) { return () => error; } finally { print("in"); } }; } catch { return undefined; } }; print(f()!()());

//@ try in arrow body in try
//= fixed: a function that `try`, `catch` or `finally` returns is returned
const f = () => { try { const g = () => { try { return () => 1; } finally { print("g"); } }; return g; } finally { print("f"); } }; print(f()()());

//@ conditional functions
const f = (c: boolean) => { try { return c ? () => 1 : () => 2; } catch { return undefined; } }; print(f(true)!(), f(false)!());

//@ catch reserved returns closure
//= fixed: a function that `try`, `catch` or `finally` returns is returned
const f = () => { try { throw "k"; } catch (error) { return () => { try { throw error; } catch (error) { return error; } }; } }; print(f()());

//@ return function that is hoisted
//= fixed: a function is written before the first statement that may call it
const f = () => { try { return g; } catch { return undefined; } function g() { return 8; } }; print(f()!());

//@ iife in try
const f = () => { try { return (() => { return () => 9; })(); } catch { return undefined; } }; print(f()!());

//@ fn returned in top-level
//= fixed: a function that `try`, `catch` or `finally` returns is returned
let h: (() => number) | undefined; const f = () => { while (true) { try { return () => 1; } catch { break; } } return undefined; }; h = f(); print(h!());

//@ in try maybe catch
//= own: `undefined` where a LuaTuple is expected is an empty one
//> fin
//> nil
//> fin
//> 1 r
type P = LuaTuple<[number, string]>; const f = (c?: P): P => { try { return c as never; } catch (e) { return $tuple(1, "c"); } finally { print("fin"); } }; print(f()[0]); print(...f([1, "r"] as unknown as P));

//@ catch undefined
//= own: `undefined` where a LuaTuple is expected is an empty one
//> nil
type P = LuaTuple<[number, string]>; const f = (c?: P): P => { try { throw 1; } catch (error) { return undefined as never; } }; print(f()[0]);

//@ finally maybe
//= own: `undefined` where a LuaTuple is expected is an empty one
//> nil
//> 1 r
type P = LuaTuple<[number, string]>; const f = (c?: P): P => { try { throw 1; } finally { return c as never; } }; print(f()[0]); print(...f([1, "r"] as unknown as P));

//@ try in loop
//= own: `undefined` where a LuaTuple is expected is an empty one
//> nil
//> 1 r
type P = LuaTuple<[number, string]>; const f = (l: Array<P | undefined>): P => { for (const c of l) { try { if (c) return c; else continue; } catch {} } return undefined as never; }; print(f([])[0]); print(...f([[1, "r"] as unknown as P]));

//@ arrow in try body returns maybe
//= own: `undefined` where a LuaTuple is expected is an empty one
//> nil
//> 1 g
type P = LuaTuple<[number, string]>; const f = (x?: P) => { try { return (): P => x as never; } catch { return undefined; } }; print(f()!()[0]); print(...f([1, "g"] as unknown as P)!());

//@ return in try
print([1, 2, 3].map((x) => { try { if (x === 2) throw "a"; return x; } catch { return -1; } }).join());

//@ try no return
let s = 0; [1, 2, 3].forEach((x) => { try { if (x === 2) throw "a"; s += x; } catch (err) { s += 100; } }); print(s);

//@ try with break in loop
let s = 0; [1, 2].forEach((x) => { for (const y of [1, 2, 3]) { try { if (y === 2) break; s += y * x; } catch {} } }); print(s);

//@ try with break in loop outer loop
let s = 0; for (const z of [1, 2]) { [1, 2].forEach((x) => { try { s += x * z; } catch {} }); if (z === 1) continue; s += 50; } print(s);

//@ error text throw
function f() { [1].forEach((x) => { throw "bad" + x; }); }
print(pcall(f)[1]);

//@ spread guarded metatable
//= kept: the program asks for something that only Luau has
const l = setmetatable([1, 2], { __newindex: () => error("read only") }) as unknown as number[]; const c = [...l]; const [ok, e] = pcall(() => { c[2] = 3; return 1; }); print(ok, c.size());

//@ spread locked metatable
//= kept: the program asks for something that only Luau has
const l = setmetatable([1, 2], { __metatable: "locked" } as never) as unknown as number[]; const [ok] = pcall(() => [...l].size()); print(ok);

//@ spread nil errors
const [ok] = pcall(() => [...(undefined as unknown as number[])].size()); print(ok);

//@ continue in switch in try
//= fixed: `continue` in a `switch` continues the loop
let s = ""; for (let i = 0; i < 4; i++) { try { switch (i) { case 1: continue; case 2: break; default: s += "d"; } s += "t"; } finally { s += "f"; } s += i; } print(s);

//@ continue in try in switch
//= fixed: `continue` in a `switch` continues the loop
let s = ""; for (let i = 0; i < 4; i++) { switch (i) { case 1: try { continue; } catch { s += "c"; } case 2: try { break; } catch { } default: try { s += "d"; } catch { } } s += i; } print(s);

//@ continue in switch in try in switch
//= fixed: `continue` in a `switch` continues the loop
let s = ""; for (let i = 0; i < 4; i++) { switch (i % 2) { case 1: try { switch (i) { case 1: continue; case 3: s += "3"; } s += "e"; } catch { } s += "x"; } s += i; } print(s);

//@ try loop callback
const out: string[] = [];
for (let i = 0; i < 4; i++) {
	try {
		if (i === 1) continue;
		[1, 2].forEach((x) => {
			if (x === i) throw `t${x}`;
			out.push(`${i}${x}`);
		});
		if (i === 3) break;
	} catch (e) {
		out.push(`c${tostring(e).size() > 0}`);
	} finally {
		out.push(`f${i}`);
	}
}
print(out.join(" "));

//@ try switch continue
//= fixed: `continue` in a `switch` continues the loop
let log = "";
for (let i = 0; i < 5; i++) {
	try {
		switch (i) {
			case 0:
				continue;
			case 1:
				log += "one ";
				break;
			case 2:
				throw "two";
			default:
				if (i === 4) break;
				log += "three ";
		}
		log += `end${i} `;
	} catch (e) {
		log += "caught ";
	}
}
print(log);

//@ catch error name in callback
function f(list: string[]) {
	const out: string[] = [];
	for (let i = 0; i < 2; i++) {
		try {
			list.forEach((x) => {
				if (x === "bad") throw x;
				out.push(x + i);
			});
		} catch (error) {
			out.push(`${error}`.sub(-3, -1));
			if (i === 0) continue;
			out.push("last");
		}
		out.push("next");
	}
	return out.join(",");
}
print(f(["a", "bad", "b"]), f(["x"]));

//@ nested switch try return
function f(a: number, b: number): string {
	switch (a) {
		case 1:
			try {
				switch (b) {
					case 1:
						return "11";
					case 2:
						throw "x";
				}
				return "1?";
			} catch {
				return "caught";
			} finally {
				log.push(a * 10 + b);
			}
		case 2:
			for (const x of [1, 2, 3]) {
				if (x === b) return `2${x}`;
			}
			break;
	}
	return "end";
}
const log: number[] = [];
print(f(1, 1), f(1, 2), f(1, 3), f(2, 2), f(2, 9), f(3, 3), log.join(","));

//@ try return in hoisted
//= fixed: a function is written before the first statement that may call it
function f(n: number) {
	return attempt();
	function attempt(): string {
		for (let i = 0; i < 3; i++) {
			try {
				if (i === n) return `r${i}`;
				if (i === 1) continue;
			} finally {
				log.push(i);
			}
			log.push(10 + i);
		}
		return "none";
	}
}
const log: number[] = [];
print(f(0), f(2), f(9), log.join(","));

//@ retry loop
function attempt(max: number) {
	const log: string[] = [];
	let tries = 0;
	for (;;) {
		tries++;
		try {
			if (tries < max) throw `fail${tries}`;
			log.push("ok");
			break;
		} catch (e) {
			log.push("retry");
			if (tries > 5) return "gave up";
			continue;
		} finally {
			log.push(`t${tries}`);
		}
	}
	return log.join(" ");
}
print(attempt(1), attempt(3), attempt(9));

//@ throw in callback finally
const log: string[] = [];
function risky(list: number[]) {
	try {
		list.forEach((x) => {
			if (x > 2) throw `big${x}`;
			log.push(`${x}`);
		});
		return "fine";
	} catch (e) {
		log.push("caught");
		return "failed";
	} finally {
		log.push("done");
	}
}
print(risky([1, 2]), risky([1, 3, 2]), log.join(" "));

//@ try in callback
const out: string[] = [];
const run = (list: number[]) =>
	list.map((x) => {
		try {
			if (x === 2) throw "two";
			return `ok${x}`;
		} catch (e) {
			return "caught";
		}
	});
print(run([1, 2, 3]).join(","));
[1, 2].forEach((x) => {
	try {
		x > 1 && error("no");
		out.push(`t${x}`);
	} catch {
		out.push(`c${x}`);
	}
});
print(out.join(","));

//@ rest try
function risky(...n: number[]) { try { if (n.size() > 2) throw "big"; return math.max(0, ...n); } catch (e) { return n.size(); } finally { bagged += n.size(); } }
let bagged = 0; print(risky(4, 2), risky(1, 2, 3), bagged);

//@ return mixed in try
//= refused noMixedLuaTupleReturn
type Two = LuaTuple<[number, string]>; declare function never(): never; function pick(f: (x: number) => Two | number) { const r = (f as (x: number) => unknown)(1); return typeOf(r); } print(pick((x) => { try { if (x > 5) return $tuple(1, "a"); return 3; } catch { return 4; } }));

//@ while true try return
//= fixed: a thrown value arrives as it was, without a position for each time that it passes on
function poll(max: number) { let n = 0; while (true) { try { n++; if (n > max) return n; if (n % 2) throw n; } catch (e) { if (e === 3) return "three"; } } } print(poll(1), poll(9));

//@ odd rest and catch
//= allowed: names that Luau reserves or can't have are renamed
const über = (...größen: number[]) => { try { if (größen.size() > 1) throw größen; return größen.size(); } catch (fehlerß) { return (fehlerß as number[]).size() * 10; } }; print(über(1), über(1, 2));

//@ try hoisted below return
//= fixed: a function is written before the first statement that may call it
function f(x: number) { try { return g(); function g() { if (x > 1) throw "big"; return x + 4; } } catch { return h(); function h() { return -x; } } }
print(f(0), f(5));

//@ try switch returns
//= fixed: a thrown value arrives as it was, without a position for each time that it passes on
function kind(x: number): string { switch (x) { case 0: try { return risky(x); } catch (e) { return `caught ${e}`; } case 1: try { risky(x); } catch { return "one"; } break; default: try { return risky(x); } finally { log += "f"; } } return "end"; }
let log = ""; function risky(x: number) { if (x % 2 === 0) throw 40 + x; return `ok${x}`; }
const [ok2, e2] = pcall(() => kind(4)); print(kind(0), kind(1), kind(3), kind(5), ok2, e2, log);

//@ try continue switch if chain
//= fixed: `continue` in a `switch` continues the loop
const out: string[] = [];
for (const x of [1, 2, 3, 4, 5]) { try { switch (x) { case 1: continue; case 2: out.push("two"); break; case 3: throw "three"; default: out.push(`d${x}`); } if (x === 4) break; out.push(`after${x}`); } catch (e) { out.push(tostring(e).match("three")[0] as string); continue; } out.push(`end${x}`); }
print(out.join(" "));

//@ try continue finally switch
//= fixed: `continue` in a `switch` continues the loop
const seen: string[] = [];
let i = 0; while (i < 6) { i++; switch (i % 3) { case 0: try { if (i === 3) continue; seen.push("z" + i); } finally { seen.push("fin" + i); } break; case 1: seen.push("a" + i); if (i > 3) continue; seen.push("b" + i); break; default: { try { if (i === 5) break; seen.push("c" + i); continue; } finally { seen.push("g" + i); } } } seen.push("|"); }
print(seen.join(" "));

//@ try nested loops
//= fixed: a thrown value arrives as it was, without a position for each time that it passes on
function find(rows: number[][], want: number) { for (let r = 0; r < rows.size(); r++) { try { for (const v of rows[r]) { if (v === want) return `${r}:${v}`; if (v < 0) break; if (v === 0) continue; if (v > 90) throw v; } } catch (e) { if (e === 99) return "99!"; continue; } count += r; } return "none"; }
let count = 0; print(find([[1, 0, 2], [3]], 3), find([[-1, 3], [4, 3]], 3), find([[95], [99], [3]], 3), find([[95], [4]], 3), count);

//@ try in callback 2
const list = [1, 2, 3, 4];
const safe = list.map((x) => { try { if (x === 2) throw "no"; return x * 10; } catch { return -1; } });
list.forEach((x) => { try { if (x % 2) return; total += x; if (x === 4) throw total; } catch (t) { total = (t as number) * 100; } finally { total++; } });
let total = 0; print(safe.join(), list.filter((x) => { try { return x > check(x); } catch { return false; } }).join()); function check(x: number) { if (x === 3) throw "three"; return 1; }

//@ try callback total
//= fixed: a thrown value arrives as it was, without a position for each time that it passes on
let sum = 0; [1, 2, 3, 4].forEach((x) => { try { if (x % 2) return; sum += x; if (x === 4) throw sum; } catch (t) { sum = (t as number) * 100; } finally { sum++; } }); print(sum);

//@ try names
//= allowed: names that Luau reserves or can't have are renamed
function names(end: number) { try { if (end) throw end; return "none"; } catch (type) { const then = type as number + 1; try { throw then; } catch (type) { return `${type}${then}`; } } }
print(names(0), names(3)); let e = "outer"; try { throw 1; } catch (e) { print(e); } try { throw 2; } catch (e) { print(e); } print(e);

//@ try closure catch
//= fixed: a thrown value arrives as it was, without a position for each time that it passes on
const fs: Array<() => unknown> = []; for (let i = 0; i < 3; i++) { try { if (i === 1) continue; throw i * 10; } catch (err) { fs.push(() => err); } } print(fs.map((f) => tostring(f())).join());

//@ try rest
function call<T extends unknown[]>(f: (...a: T) => number, ...args: T) { try { return f(...args); } catch (e) { return args.size(); } }
print(call((a: number, b: number) => a + b, 1, 2), call((...x: number[]) => { throw x.size(); }, 1, 2, 3), call(() => 7));

//@ try tuple
function pair(x: number): LuaTuple<[number, string?]> { try { if (x === 0) return $tuple(1, "a"); if (x === 1) throw "e"; return other(x); } catch { return $tuple(-1); } finally { runs++; } }
function other(x: number): LuaTuple<[number, string?]> { return $tuple(x); } let runs = 0; for (const x of [0, 1, 2]) { const [a, b] = pair(x); print(a, b ?? "-"); } print(runs);

//@ try tuple loop catch
//= fixed: a thrown value arrives as it was, without a position for each time that it passes on
function firstBad(...n: number[]): LuaTuple<[boolean, number?]> { for (const x of n) { try { if (x > 5) return $tuple(true, x); if (x < 0) throw x; } catch (e) { return $tuple(false, e as number); } } return $tuple(false); }
print(firstBad(1, 7)[1] ?? "-", firstBad(1, -2)[1] ?? "-", firstBad(1)[1] ?? "-", select("#", ...firstBad(1)) as unknown as number);

//@ try condition
//= fixed: a thrown value arrives as it was, without a position for each time that it passes on
const cfg: { hp?: number; name?: string } = { hp: 0, name: "" };
function ready() { try { if (cfg.hp && cfg.name) return "both"; if (!cfg.hp || !cfg.name) throw cfg.hp ?? "none"; return "?"; } catch (e) { return `c${e}`; } } print(ready()); cfg.hp = undefined; print(ready()); cfg.hp = 3; cfg.name = "x"; print(ready());

//@ try do while
//= fixed: a thrown value arrives as it was, without a position for each time that it passes on
let tries = 0; const errs: string[] = []; do { tries++; try { if (tries < 3) throw tries; break; } catch (e) { errs.push(`e${e}`); if (tries === 2) continue; errs.push("."); } finally { errs.push("f"); } } while (tries < 5); print(tries, errs.join(""));

//@ try for incrementor
const parts: string[] = []; for (let a = 0, b = 10; a < b; a += 2, b--) { try { if (a === 2) continue; if (a === 6) break; parts.push(`${a}/${b}`); } catch {} finally { parts.push("f"); } } print(parts.join(" "));

//@ try optional
interface Svc { get?: (k: string) => string | undefined; data?: { list: string[] } } const svcs: Array<Svc | undefined> = [undefined, {}, { get: (k) => { if (k === "bad") throw "bad"; return k === "nil" ? undefined : k + "!"; }, data: { list: ["l"] } }];
function get(i: number, k: string) { try { return svcs[i]?.get?.(k) ?? svcs[i]?.data?.list.join() ?? "none"; } catch { return "err"; } } print(get(0, "a"), get(1, "a"), get(2, "a"), get(2, "nil"), get(2, "bad"));

//@ try direct initializer
function load(ids: number[]) { let out = ids.map((x) => x); try { const good = ids.filter((x) => { if (x > 8) throw "x"; return x > 1; }); out = [...good, 0]; } catch { const all = [...ids, -1]; out = all; } return out.join("/"); } print(load([1, 2, 3]), load([1, 9]));

//@ try rethrow
//= fixed: a thrown value arrives as it was, without a position for each time that it passes on
function deep(n: number): number { if (n === 0) throw 7; try { return deep(n - 1); } catch (e) { hops++; throw e; } } let hops = 0; try { deep(3); } catch (e) { print(e === 7, hops); }

//@ try class2
class Store2 { items: number[] = []; add(...n: number[]) { try { n.forEach((x) => { if (x < 0) throw x; this.items.push(x); }); return this; } catch (e) { this.items.push(0); return this; } finally { this.items.push(99); } } } print(new Store2().add(1, 2).add(3, -1, 4).items.join());

//@ try empty catch value
function quiet(x: number) { try { if (x) throw "x"; return "fine"; } catch {} return "after"; } function quiet2(x: number) { let r = "r"; try { if (x) throw "x"; r = "ok"; } catch {} return r; } print(quiet(0), quiet(1), quiet2(0), quiet2(1));

//@ try undefined return
function u(x: number): number | undefined { try { if (x === 1) return undefined; if (x === 2) throw 1; if (x === 3) return 3; } catch { return; } finally { ends++; } after++; return 9; } let ends = 0, after = 0; print(u(0), u(1), u(2), u(3), ends, after);

//@ try void
function v(x: number) { try { if (x === 1) return; if (x === 2) throw 1; } catch { return; } calls++; } let calls = 0; v(0); v(1); v(2); v(3); print(calls);

//@ try break loop in try
function g(n: number) { try { for (let i = 0; i < n; i++) { if (i === 3) break; if (i === 5) return "never"; } while (true) { if (n > 2) return `n${n}`; break; } throw "end"; } catch { return "caught"; } } print(g(1), g(4));

//@ try function in try
function mk() { try { const inner = () => { try { return 1; } finally { t++; } }; return inner; } catch { return () => 2; } finally { t += 10; } } let t = 0; print(mk()(), t);

//@ all shop
interface Item { id: string; price?: number; tags?: string[] } class Shop { static opened = 0; private stock = new Map<string, number>(); log: string[] = []; constructor(readonly name: string, ...items: Item[]) { Shop.opened++; items.forEach((i) => this.add(i, 2)); }
	add(item: Item, amount = 1) { const now = this.stock.get(item.id) ?? 0; this.stock.set(item.id, now + amount); if (item.tags?.includes("rare")) this.log.push(`rare ${item.id}`); return this; }
	buy(id: string, coins: number): LuaTuple<[boolean, string]> { try { const left = this.stock.get(id); if (!left) throw `none of ${id}`; if (coins < price(id)) return $tuple(false, "poor"); this.stock.set(id, left - 1); return $tuple(true, id); } catch (e) { return $tuple(false, (e as string).size() > 3 ? "none" : "?"); } finally { this.log.push("buy"); } } }
const prices: Record<string, number> = { a: 5, b: 0 }; function price(id: string) { return prices[id] || 1; }
const shop = new Shop("s", { id: "a" }, { id: "b", tags: ["rare"] }); print([["a", 5], ["a", 4], ["b", 1], ["b", 1], ["b", 1], ["c", 9]].map(([id, c]) => { const [ok, why] = shop.buy(id as string, c as number); return `${ok}:${why}`; }).join(" ")); print(shop.log.join(), Shop.opened);

//@ all event bus
//= fixed: a thrown value arrives as it was, without a position for each time that it passes on
class Bus<T extends unknown[]> { private handlers = new Set<(...a: T) => void>(); on(h: (...a: T) => void) { this.handlers.add(h); return () => this.handlers.delete(h); } once(h: (...a: T) => void) { const off = this.on((...a: T) => { off(); h(...a); }); return off; } fire(...a: T) { for (const h of [...this.handlers]) { try { h(...a); } catch (e) { errors.push(typeIs(e, "string") ? "s" : tostring(e)); } } return this.handlers.size(); } } const errors: string[] = [];
const bus = new Bus<[number, string?]>(); let sum = 0; bus.on((n) => (sum += n)); bus.once((n, s) => { sum += s ? s.size() : 100; }); const off = bus.on((n) => { if (n > 2) throw n; }); print(bus.fire(1, "abc"), bus.fire(3), sum, errors.join()); off(); print(bus.fire(5), sum, errors.size());

//@ all save retry
let fails = 2; const calls: string[] = []; function save(key: string, data: object) { calls.push(key); if (fails-- > 0) throw { code: 503, key }; return true; } function retry<T>(times: number, run: (n: number) => T): T | undefined { for (let i = 1; i <= times; i++) { try { return run(i); } catch (e) { const { code } = e as { code: number }; calls.push(`e${code}`); if (code !== 503) throw e; if (i === times) break; } finally { calls.push(`#${i}`); } } calls.push("gave up"); return undefined; } print(retry(3, (n) => save(`k${n}`, {})), calls.join()); fails = 9; calls.clear(); print(retry(2, () => save("z", {})), calls.join());

//@ all nested everything
function process(rows: Array<Array<number | string>>) { const out: string[] = []; for (let r = 0; r < rows.size(); r++) { const row = rows[r]; let acc = 0; try { row.forEach((v, c) => { switch (v) { case "": return; case 0: acc += 100; return; default: acc += (v as number) * (c + 1); } if (acc > 1000) throw "too big"; }); if (!acc) continue; out.push(`${r}:${acc}`); } catch { out.push(`${r}:big`); if (r === 2) break; } finally { out.push("."); } } return out.join(""); } print(process([[1, 2], [], [0, 0, 999], [5]]), process([[0], [2000], [3]]));

//@ thrown text
//= kept: a thrown text has its position before it
try { throw "x"; } catch (e) { print(e === "x"); }

//@ effects
let count = 0; function f() { try { count++; } catch { count = 100; } return 1; } function g() { try { throw 1; } catch { count += 10; } return 2; }
print([count, f(), count].join(",")); print([count, g(), count, f() + count].join(",")); const o = { v: 1 }; const h = () => { try { o.v++; } catch { } return o.v; }; print(o.v, h(), o.v); print(o.v + h() + o.v);

//@ nested closures
let s = "a"; const m = () => { try { s += "b"; return s; } catch { return "x"; } }; print(`${s}${m()}${s}`); const t = [s, m(), s]; print(t.join(","));

//@ number
//= fixed: a thrown value arrives as it was, without a position for each time that it passes on
try { throw 5; } catch (e) { print(e === 5); }

//@ enum and union
//= fixed: a thrown value arrives as it was, without a position for each time that it passes on
const enum K { A = 3 } function f(x: number | string) { throw x; } try { throw K.A; } catch (e) { print(e === 3); } try { f(4); } catch (e) { print(e === 4); }

//@ rethrow through layers
function inner() { try { throw { m: 1 }; } finally { print("f"); } } try { try { inner(); } catch (e) { throw e; } } catch (e) { print((e as { m: number }).m); }

//@ rethrow string once
//= fixed: a thrown value arrives as it was, without a position for each time that it passes on
let first: unknown; try { try { try { error("boom"); } catch (e) { first = e; throw e; } } finally { } } catch (e) { print(e === first); }

//@ reassigned
try { try { throw "a"; } catch (e) { e = "b"; throw e; } } catch (e) { print((e as string).size() > 0); }

//@ unknown value
//= fixed: a thrown value arrives as it was, without a position for each time that it passes on
function f(x: unknown) { throw x; } try { f("lit"); } catch (e) { print(e === "lit"); } try { f(undefined); } catch (e) { print(e === undefined); }

//@ throw null-ish and boolean
try { throw true; } catch (e) { print(e === true); } try { throw undefined; } catch (e) { print(e); }

//@ generic
//= fixed: a thrown value arrives as it was, without a position for each time that it passes on
function f<T>(x: T) { throw x; } try { f(4); } catch (e) { print(e === 4); }

//@ prereq
//= fixed: a thrown value arrives as it was, without a position for each time that it passes on
let n = 1; try { throw n++; } catch (e) { print(e === 1, n); }

//@ shadowed error and nested functions
//= fixed: a thrown value arrives as it was, without a position for each time that it passes on
try { throw 1; } catch (error) { const f = () => { throw error; }; try { f(); } catch (e) { print(e === 1); } }

//@ simple
try { error("a"); } catch (e) { print(typeIs(e, "string")); } print("after");

//@ no var, empty
try { error("a"); } catch { } try { error("b"); } catch (e) { } try { print(1); } catch { print("no"); } print("after");

//@ return both
//= fixed: a thrown value arrives as it was, without a position for each time that it passes on
function f(x: number): number { try { if (x === 0) throw 1; return x; } catch (e) { return -(e as number); } } print(f(0), f(5));

//@ return try fall catch
//= fixed: a thrown value arrives as it was, without a position for each time that it passes on
function f(x: number) { try { if (x === 0) throw 1; return x; } catch (e) { print("c", e); } return "end"; } print(f(0), f(5));

//@ mixed exits
function f(x: number) { for (const i of [1, 2, 3, 4]) { try { if (i === x) return "r" + i; if (i === 2) continue; if (i === 3) break; print("b", i); } catch (e) { print("never"); } print("t", i); } return "end"; } print(f(1)); print(f(2)); print(f(3)); print(f(9));

//@ exits in catch
//= fixed: a thrown value arrives as it was, without a position for each time that it passes on
function f(x: number) { for (const i of [1, 2, 3, 4]) { try { throw i; } catch (e) { if (e === x) return "r" + i; if (e === 2) continue; if (e === 3) break; print("b", i); } print("t", i); } return "end"; } print(f(1)); print(f(2)); print(f(3)); print(f(9));

//@ both with fall
//= fixed: a thrown value arrives as it was, without a position for each time that it passes on
function f(x: number) { let n = 0; while (true) { n++; try { if (n === x) return n; if (n > 5) break; if (n % 2 === 0) throw n; } catch (e) { if (e === 4) continue; print("c", e); } print("n", n); } return -1; } print(f(3), f(100));

//@ return undefined differs from fall
function f(x: boolean) { try { if (x) return undefined; } catch { } return "fell"; } print(f(true), f(false)); function g(x: boolean) { try { if (x) return; } catch { return "no"; } return "fell"; } print(g(true), g(false));

//@ outer e
//= fixed: a thrown value arrives as it was, without a position for each time that it passes on
const e = "outer"; try { throw 1; } catch (e) { print(e); } print(e); function f() { try { print(e); throw 2; } catch (e) { const g = () => e; print(g()); } return e; } print(f());

//@ later e
//= fixed: a thrown value arrives as it was, without a position for each time that it passes on
try { throw 1; } catch (e) { print(e); } { const e = 5; print(e); } function f() { try { throw 1; } catch (err) { print(err); } let err = 7; err++; return err; } print(f());

//@ shorthand and typeof
//= fixed: a thrown value arrives as it was, without a position for each time that it passes on
function f() { try { throw 3; } catch (e) { return { e }; } } print((f() as { e: number }).e); function g() { try { throw 3; } catch (e) { const x = [e]; return x.size(); } } print(g());

//@ destructured
//= refused noAny, noUnsupportedIteration
try { throw { m: 1, n: [2, 3] }; } catch ({ m, n: [a] }: any) { print(m, a); }

//@ closures in loop
//= fixed: a thrown value arrives as it was, without a position for each time that it passes on
const fs: (() => unknown)[] = []; for (const i of [1, 2, 3]) { try { throw i * 10; } catch (e) { fs.push(() => e); e = (e as number) + 1; } } for (const f of fs) print(f());

//@ nested
//= fixed: a thrown value arrives as it was, without a position for each time that it passes on
function f(x: number) { try { try { if (x === 1) return "a"; if (x === 2) throw 5; } catch (e) { if (x === 2) throw 6; return "never"; } return "b"; } catch (e) { return e; } } print(f(1), f(2), f(3));

//@ finally outer, returns in catch inner
function f(x: number) { try { try { throw 1; } catch (e) { if (x === 1) return "in"; } return "mid"; } finally { print("fin"); } } print(f(1), f(2));

//@ switch
//= fixed: `continue` in a `switch` continues the loop
function f(x: number) { for (const i of [1, 2]) { switch (x) { case 1: try { break; } catch { } case 2: try { throw 1; } catch { break; } case 3: try { continue; } catch { } case 4: try { throw 1; } catch { continue; } default: print("d"); } print("after", i); } } for (const i of [1, 2, 3, 4, 5]) f(i);

//@ tuples
function f(x: number): LuaTuple<[number, string?, number?]> { try { if (x === 0) throw 1; return $tuple(x, undefined, 3); } catch (e) { return $tuple(-1, "c"); } } print(...f(0)); print(...f(1)); print(select("#", ...f(1)));

//@ tuple nested finally
function f(x: number): LuaTuple<[number, string?]> { try { try { if (x === 0) throw 1; return $tuple(x, "t"); } finally { print("f"); } } catch (e) { return $tuple(-1, "c"); } } print(...f(0)); print(...f(1));

//@ methods this args
class A { v = 5; f(...a: number[]) { try { return this.v + a.size(); } catch { return this.v; } } constructor() { try { this.v = 6; return; } catch (e) { this.v = 7; } } } print(new A().f(1, 2));

//@ do while continue
let i = 0; do { i++; try { if (i === 2) continue; if (i === 4) break; } catch { } print(i); } while (i < 6); let j = 0; do { j++; try { throw 1; } catch { if (j === 2) continue; if (j === 4) break; } print(j); } while (j < 6);

//@ for with closures and continue
//= fixed: a thrown value arrives as it was, without a position for each time that it passes on
for (let i = 0; i < 4; i++) { try { if (i === 1) continue; throw i; } catch (e) { if (e === 2) continue; print(e); } } for (let i = 0, f = () => i; i < 3; i++) { try { throw 1; } catch { if (i === 1) continue; } print(f(), i); }

//@ return function and object and call
//= fixed: a function that `try`, `catch` or `finally` returns is returned
function f(x: number) { try { return () => x; } catch { return () => 0; } } print(f(3)()); const h = (): number | undefined => undefined; function g() { try { return h(); } catch { return 1; } } print(g());

//@ catch throws keeps message
try { try { throw { a: 1 }; } catch (e) { throw { b: e }; } } catch (e) { print((e as { b: { a: number } }).b.a); }

//@ void functions
function v(): void { try { return; } catch { print("c"); } print("no"); } v(); const w = (): void => { try { return print("p"); } catch { } }; w();

//@ exports in module scope
//= fixed: a thrown value arrives as it was, without a position for each time that it passes on
export let count = 0; try { count++; throw count; } catch (e) { count = 10 + (e as number); } print(count);

//@ names
//= fixed: a thrown value arrives as it was, without a position for each time that it passes on
function f() { try { throw 1; } catch (error) { try { throw error; } catch (self) { return self; } } } print(f()); class B { x = 1; m() { try { throw 1; } catch (self) { print(self); } return this.x; } } print(new B().m());

//@ catch var same name twice in scope with closure
//= fixed: a thrown value arrives as it was, without a position for each time that it passes on
function f() { let g!: () => unknown; try { throw 1; } catch (e) { g = () => e; } try { throw 2; } catch (e) { print(g(), e); } return g(); } print(f());

//@ parenthesised nested function return in try
function f() { try { const g = () => { try { return 1; } catch { return 2; } }; return g() + 1; } catch { return 0; } } print(f());

//@ if else exits
function f(x: number) { try { if (x > 1) { return "big"; } else { throw "small"; } } catch { print("s"); } return "x"; } print(f(2), f(1));

//@ order of result
let log = ""; const t = (s: string) => { log += s; return s; }; function f() { try { return t("a") + t("b"); } catch { return t("c"); } } f(); print(log);

//@ return in callback inlined loop inside try
function f(l: number[]) { try { const r = l.map(x => { if (x > 1) return x * 2; return x; }); l.forEach(x => { if (x === 2) return; print(x); }); return r.join(","); } catch { return "c"; } } print(f([1, 2, 3]));

//@ try in arrow in try with loops
function f() { for (const i of [1, 2, 3]) { const g = () => { for (const j of [1, 2]) { try { if (j === 1) continue; return i * j; } catch { break; } } return 0; }; try { if (g() === 4) break; print(g()); } catch { print("x"); } } return "e"; } print(f());

//@ catch var in template and compound
//= fixed: a thrown value arrives as it was, without a position for each time that it passes on
let s = ""; for (const i of [1, 2]) { try { throw i; } catch (n) { s += `${n}`; s += tostring(n) + (n as number) * 2; } } print(s);

//@ optional call and prereqs in return
const o: { f?: (x: number) => number } = { f: x => x + 1 }; let k = 0; function f() { try { return o.f?.(k++) ?? k++; } catch { return -1; } } print(f(), k);

//@ ternary and logical returns
function f(a?: string) { try { return a !== undefined && a.size() > 1 ? a : a ?? "none"; } catch { return "c"; } } print(f(), f("x"), f("xy"));

//@ throw in finally with return
//= fixed: a thrown value arrives as it was, without a position for each time that it passes on
function f() { try { try { return 1; } finally { throw 2; } } catch (e) { return e; } } print(f());

//@ finally with continue and break in loop
function f() { const r: number[] = []; for (const i of [1, 2, 3, 4]) { try { if (i === 1) continue; if (i === 4) return "ret"; } finally { r.push(i); if (i === 2) continue; if (i === 4) break; } r.push(i * 10); } return r.join(","); } print(f());

//@ class getter-like static and super in try
class A { static n = 1; m() { return "A"; } } class B extends A { m() { try { return super.m() + "B"; } catch { return "c"; } } static s() { try { return this.n; } catch { return 0; } } } print(new B().m(), B.s());

//@ constructor try
class C { x: number; constructor(a: number) { try { if (a > 1) throw 1; this.x = a; } catch { this.x = -1; } } } print(new C(1).x, new C(2).x);

//@ vararg in try
function f(...a: number[]) { try { return a.size() + math.max(...a); } catch { return 0; } } print(f(1, 5, 3));

//@ nested function decl hoist in try
//= fixed: a function is written before the first statement that may call it
function f() { try { return g(); function g() { return 4; } } catch { return 0; } } print(f());

//@ hoisted var used in catch
//= fixed: a thrown value arrives as it was, without a position for each time that it passes on
function f() { let r = 1; try { r = 2; const z = r * 2; if (z > 3) throw z; } catch (z) { r += z as number; } return r; } print(f());

//@ throw non literal string var
const msg = "abc"; try { throw msg; } catch (e) { print((e as string).size() >= 3); }

//@ in try 3
function q(b: boolean) { try { b && error("e1"); print("no err"); } catch (e) { print("caught") } } q(true); q(false);

//@ continue break throw
//= fixed: a function is written before the first statement that may call it
for (const i of [1, 2, 3]) { if (i === 2) { print(k(i)); continue; function k(n: number) { return n * 10 } } print(i); }
function t() { throw msg(); function msg() { return "boom" } }
try { t() } catch (e) { print(e) }

//@ in try 4
//= fixed: a function is written before the first statement that may call it
function f() { try { return g(); function g() { return "try" } } finally { h(); function h() { print("fin") } } }
print(f());

//@ return in try 2
class S { v = 0; constructor(x: number) { try { if (x > 1) return; this.v = x; } finally { print("fin") } } } print(new S(5).v, new S(1).v);

//@ switch and try
//= fixed: `continue` in a `switch` continues the loop
const n = [6][0]; for (let i = 0; i < n; i++) { switch (i) { case 1: continue; case 2: { try { if (i === 2) continue; } finally { print("fin") } } case 4: break; } try { if (i === 3) continue; if (i === 5) break; } catch { } print(i); }

//@ throw
function f(s: number) { switch (s) { case 1: throw "x"; case 2: return 5; } return 0 } print(f(2), f(3), pcall(() => f(1))[0]);

//@ try in clause
function f(x: number) { switch (x) { case 1: try { return "t"; } finally { print("fin"); } case 2: try { print("in"); break; } catch { } print("no"); break; default: try { throw "e" } catch (e) { print("caught") } } return "end" } print(f(1)); print(f(2)); print(f(3));

//@ try with continue
//= fixed: `continue` in a `switch` continues the loop
for (const x of [1, 2, 3]) { switch (x) { case 1: try { continue; } finally { print("f") } break; case 2: try { print("ok"); } catch { } break; } print(x); }

//@ loops with switch return try
//= fixed: `continue` in a `switch` continues the loop
function g(xs: number[]) { for (let i = 0, n = xs.size(); i < n; i++) { switch (xs[i]) { case 0: continue; case 1: try { if (i > 2) return "r" + i; break; } finally { print("f", i); } case 2: for (let j = 0; j < i; j++) { if (j === 1) break; print("j", j); } break; default: return "d" + i; } print("t", i); } return "end"; } print(g([0, 1, 2, 1, 5])); print(g([0, 1, 2, 5])); print(g([]));

//@ try finally early
//= fixed: a function is written before the first statement that may call it
function f() { try { return work(); } catch (e) { return fail(e); } finally { clean(); } function work(): string { throw "bad" } function fail(e: unknown) { return "caught" } function clean() { print("clean") } } print(f());
