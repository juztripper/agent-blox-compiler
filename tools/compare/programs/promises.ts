//@ 1
async function w(n:number){ return n*2 } async function f(){ let s=0; for(let i=0;i<4;i++){ s += await w(i) } return s } f().then(v=>print(v));

//@ 2
async function f(){ throw "oops" } async function g(){ try { await f(); print("no") } catch(e){ print("caught") } finally { print("fin") } return 7 } g().then(v=>print(v));

//@ 3
async function a(){ return 1 } let x=10; async function f(){ x += await (async()=>{x=100; return 1})(); print(x) } f();

//@ 4
//= kept: an awaited value that is there arrives at once in Luau
async function f(){ print("1"); await Promise.resolve(1); print("3") } f(); print("2");

//@ 5
async function f(){ return await Promise.all([1,2,3].map(async x=>x*2)) } f().then(v=>print(v[0],v[1],v[2]));

//@ 6
//= refused expectedFunctionGotMethod
const o={f:(x:number)=>x, g(x:number){return x}, h:function(x:number){return x}, async a(){return 3}, ["c"+1](){return 9}} as {f(this:void,x:number):number,g(x:number):number,h(x:number):number,a():Promise<number>} & Record<string,()=>number>; print(o.f(1),o.g(2)); print(o["c1"]());

//@ 7
async function f(){ const [ok,v]=pcall(()=>5); return v } f().then(v=>print(v));

//@ 8
//= fixed: a thrown value arrives as it was, without a position for each time that it passes on
async function f(){ throw "x" } async function g(){ await f() } g().catch(e=>print(e));

//@ 9
//= kept: an awaited value that is there arrives at once in Luau
async function w(n:number):Promise<number>{ return n<=0?0:(await w(n-1))+1 } w(3).then(v=>print(v)); const z=async(n:number):Promise<number>=>n<=0?0:(await z(n-1))+1; z(2).then(v=>print(v));

//@ 10
async function f(){ const v=async(n:number)=>n; print((await v(1))+(await v(2))); const a=[await v(1),await v(2)]; print(a[1]); const o={x:await v(5)}; print(o.x); for(const x of [await v(1),2]) print(x); while(await v(0)){} const t=(await v(1))?await v(3):await v(4); print(t); print(`${await v(6)}`); switch(await v(1)){ case await v(1): print("m") } return await v(9)||1 } f().then(v=>print(v));

//@ 11
//= kept: an awaited value that is there arrives at once in Luau
function f(...a:number[]){ try { return a.size() } catch { return -1 } } print(f(1,2)); async function g(...a:number[]){ return a.size() } g(1,2,3).then(v=>print(v)); const h=(...a:number[])=>{ const k=()=>a[0]; return k() }; print(h(4));

//@ 12
//= allowed: names that Luau reserves or can't have are renamed
const TS=5; async function f(){ return 1 } f().then(v=>print(v,TS));

//@ 13
//= fixed: `continue` in a `switch` continues the loop
async function f(){ for(const x of [1,2,3]){ switch(x){ case 1: continue; case 2: await Promise.resolve(1); break; default: return x } print("post",x) } } f().then(v=>print(v));

//@ async
//= fixed: a function that `try`, `catch` or `finally` returns is returned
const f = () => { try { return async () => 9; } catch { return undefined; } };
f()!().then((v) => print(v));

//@ async never
async function f(): Promise<[number]> { return undefined as never; }
f().then((v) => print(v));

//@ async fn returned in try in async, catch(error)
//= fixed: a function that `try`, `catch` or `finally` returns is returned
async function f() { try { return async (n: number) => { try { if (n > 1) throw { n }; return n; } catch (error) { return (error as { n: number }).n * 10; } }; } catch (error) { return undefined; } } f().then(async (g) => { print(await g!(1)); print(await g!(2)); });

//@ async arrow in try
//= fixed: a function that `try`, `catch` or `finally` returns is returned
const f = () => { try { return async () => 1; } catch { return undefined; } }; f()!().then(v => print(v));

//@ async outer
//= fixed: a function that `try`, `catch` or `finally` returns is returned
async function f() { try { return () => 3; } catch { return undefined; } } f().then(g => print(g!()));

//@ async callback
let s = 0; [1, 2, 3].forEach(async (x) => { s += x; }); print(s);

//@ async map
const ps = [1, 2].map(async (x) => x * 2); print(ps.size());

//@ async inside
//= kept: the program asks for something that only Luau has
const r: number[] = []; const go = async () => { [1, 2].forEach((x) => { r.push(x); }); const y = await Promise.resolve(5); [y].forEach((z, i) => { r.push(z + i); }); return r.map((q) => q * 2); }; print(go().expect().join("|"));

//@ async inline await outer
const f = async () => { let s = 0; for (const x of [1, 2]) { [x].forEach((y) => { s += y; }); } return s; }; f().then((v) => print(v));

//@ async loop
async function work(n: number) {
	let s = 0;
	for (let i = 0; i < n; i++) {
		if (i === 1) continue;
		s += await Promise.resolve(i);
	}
	[1, 2].forEach((x) => (s += x));
	return s;
}
work(4).then((v) => print("done", v));

//@ loop index async callback
const list = [1, 2];
const out: string[] = [];
for (let i = 0; i < list.size(); i++) {
	list.forEach(async (x) => {
		await Promise.resolve(1);
		out.push(`${i}${x}`);
	});
}
Promise.resolve(1)
	.then(() => {})
	.then(() => {})
	.then(() => {})
	.then(() => print([...out].sort().join(",")));

//@ promise chain
const log: string[] = [];
async function load(n: number) {
	log.push(`load${n}`);
	if (n === 2) throw "bad";
	return n * 2;
}
async function all() {
	const out: number[] = [];
	for (let i = 0; i < 4; i++) {
		try {
			const v = await load(i);
			if (v === 0) continue;
			out.push(v);
		} catch {
			out.push(-1);
		}
	}
	return out;
}
all().then((out) => print(out.join(","), log.join(",")));

//@ try async
//= fixed: a thrown value arrives as it was, without a position for each time that it passes on
const res: string[] = []; const work = async (x: number) => { try { if (x === 1) throw "one"; await Promise.delay(0.01); if (x === 2) throw 2; return `v${x}`; } catch (e) { return `c${typeIs(e, "number") ? e : "s"}`; } finally { res.push(`f${x}`); } };
Promise.all([work(0), work(1), work(2)]).then((all) => print(all.join(), res.sort().join()));

//@ async cancel
//= own: a cancelled async function runs its `finally` at once
//> fin
//> after
async function f() { try { await Promise.delay(10); } finally { print("fin"); } } const p = f(); p.cancel?.(); print("after");

//@ async effects
let n = 0; const inc = async () => { n++; return n; }; async function r() { print([n, await inc(), n].join(",")); } r();

//@ async rethrow
//= fixed: a thrown value arrives as it was, without a position for each time that it passes on
async function f() { throw "boom"; } async function k() { try { await f(); } catch (e) { print(e); } } k();

//@ finally throws
//= fixed: an error in a `finally` handler rejects the promise that `finally` returned
async function main() { let r!: (v: number) => void; const p = new Promise<number>(res => { r = res; }); const f = p.finally(() => { throw "x"; }); task.spawn(async () => { print("w", await p); }); r(1); try { await f; } catch { print("rej"); } } main();

//@ all race any
const d = (n: number, t: number) => Promise.delay(t).then(() => n); async function main() { print((await Promise.all([d(1, 0.02), d(2, 0.01)])).join(",")); print(await Promise.race([d(1, 0.05), d(2, 0.01)])); print(await Promise.any([Promise.reject(1) as Promise<number>, d(3, 0.01)])); try { await Promise.all([d(1, 0.01), Promise.reject("no")]); } catch (e) { print("all rej"); } } main();

//@ order
const log: string[] = []; async function a() { log.push("a1"); await Promise.delay(0.01); log.push("a2"); return "a"; } async function b() { log.push("b1"); const r = await a(); log.push("b2" + r); throw { m: 1 }; } async function main() { log.push("m1"); try { await b(); } catch (e) { log.push("c" + (e as { m: number }).m); } finally { log.push("f"); } print(log.join(" ")); } main(); log.push("sync");

//@ loops with await
async function main() { let s = 0; for (const i of $range(1, 5)) { if (i === 3) continue; await Promise.delay(0); s += i; if (i === 4) break; } print(s); let k = 0; while (k < 3) { await Promise.resolve(); k++; } print(k); } main();

//@ await rejects literal
//= fixed: a thrown value arrives as it was, without a position for each time that it passes on
async function main() { try { await Promise.reject("nf"); } catch (e) { print(e === "nf"); } try { await Promise.reject(5); } catch (e) { print(e === 5); } } main();

//@ returned promise
async function i() { return 4; } async function o() { return i(); } async function main() { print(await o()); print(await (async () => await o())()); } main();

//@ chain
Promise.resolve(1).then(v => { throw "e" + v; }).catch(() => 7).then(v => print(v)).finally(() => print("fin"));

//@ await twice
//= fixed: a thrown value arrives as it was, without a position for each time that it passes on
async function a() { error("boom"); } async function b() { await a(); } async function m() { let first: unknown; try { await a().catch(e => { first = e; throw e; }); } catch (e) { print(e === first || typeIs(e, "table")); } try { await b(); } catch (e) { print((e as string).size() < 40); } } m();

//@ await reject literal
//= own: a thrown value arrives as it was, without a position for each time that it passes on
//> true
//> true
//> expect
async function main() { try { await Promise.reject("nf"); } catch (e) { print(e === "nf"); } try { await Promise.reject(5); } catch (e) { print(e === 5); } try { Promise.reject("x").expect(); } catch (e) { print("expect"); } } main();

//@ async 2
async function f(x: number) { try { await Promise.delay(0); if (x === 1) throw "z"; return await Promise.resolve(x); } catch (e) { await Promise.delay(0); return "c"; } } async function m() { print(await f(1), await f(2)); } m();

//@ async loops try finally
async function f() { const r: string[] = []; for (const i of [1, 2, 3]) { try { await Promise.delay(0); if (i === 2) continue; if (i === 3) return r.join(","); r.push("a" + i); } catch { r.push("c"); } finally { await Promise.delay(0); r.push("f" + i); } } return "no"; } f().then(v => print(v));

//@ promise in try without await is not caught
function f() { try { return Promise.reject("x"); } catch { return Promise.resolve("c"); } } (f() as Promise<string>).catch(e => print("outer", e));

//@ await
//= kept: an awaited value that is there arrives at once in Luau
async function a(b: boolean) { b && await d(); print("after", b); } async function d() { print("d") } a(true); a(false);

//@ async 3
//= fixed: a function is written before the first statement that may call it
main().then((v) => print("done", v));
async function main() { print("in"); return 5 }

//@ async self
//= fixed: a function is written before the first statement that may call it
async function run(n: number): Promise<number> { return n <= 0 ? 0 : go(n) }
run(2).then((v) => print(v));
async function go(n: number): Promise<number> { if (n > 0) return go(n - 1); return 9 }

//@ async closure
const n = [3][0]; for (let i = 0; i < n; i++) { (async () => { print("a", i); })(); }

//@ async early await
//= fixed: a function is written before the first statement that may call it
start().then(() => print("end")); async function start() { const v = await load(); print(v); for (const x of [1, 2]) { await step(x); } } async function load() { return "loaded" } async function step(n: number) { print("step", n) }

//@ lists of promises that have settled and that wait
const wait = (s: number) => new Promise<number>((r) => { task.delay(s, () => r(s * 100)); });
async function load(n: number) { if (n % 2 === 0) await wait(0.01 * n); return n * 10; }
async function run() { const all = await Promise.all([load(1), load(2), load(3), load(4)]); print(all[0], all[1], all[2], all[3]); const mixed = [Promise.resolve(1), load(2), Promise.resolve(3)]; const read = await Promise.all(mixed); print(read[0], read[1], read[2]); const s = await Promise.allSettled([Promise.resolve(1), load(2)]); print(s.size()); const r = await Promise.resolve(load(4)); print(r); try { await Promise.all([Promise.resolve(1), load(3), (async () => { throw "no"; })()]); } catch { print("failed"); } }
void run();
