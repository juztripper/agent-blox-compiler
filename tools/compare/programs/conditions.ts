//@ 1
const {a=5,b:{c=print("def")===undefined?1:2}={},...r}={a:undefined as number|undefined,b:undefined as {c?:number}|undefined,x:1,y:2}; print(a,c,r.x,r.y);

//@ 2
const nan=0/0; print(nan<1, nan>=1, !(nan<1)); if(!(nan<1)) print("ok"); let v:number|undefined=nan; print(v?"t":"f"); print(v&&"x");

//@ 3
const f=(x:number|undefined)=>x?"t":"f"; print(f(0),f(1),f(undefined),f(0/0)); const g=(s?:string)=>s?"t":"f"; print(g(""),g("a"),g());

//@ 4
function f<T>(x:T){ return x?"t":"f" } print(f(0),f(""),f(false),f(1),f(undefined));

//@ 5
let s=""; s||="x"; print(s); let n=0; n||=4; print(n); n&&=7; print(n); let u:number|undefined; u??=0; print(u); u??=9; print(u);

//@ 6
const f=(a:0|1|2)=>a?"y":"n"; print(f(0),f(1)); const g=(a:"" | "q")=>a&&1; print(g(""),g("q"));

//@ 7
const f=(x:number|string|undefined|boolean)=>(x&&"T")||"F"; print(f(0),f(""),f(false),f(undefined),f(3),f("a"),f(true));

//@ 8
interface N extends Number {} const f=(x:number&{_b?:1})=>x?"t":"f"; print(f(0 as number&{_b?:1}));

//@ 9
const f=(x:{}|undefined)=>x?"t":"f"; print(f(0),f(""),f(false),f({}));

//@ 10
const f=<T extends number|string>(x:T)=>x?"t":"f"; print(f(0),f("")); const g=<T extends {a:number|string},K extends keyof T>(o:T,k:K)=>o[k]?"t":"f"; print(g({a:0},"a"));

//@ 11
const f=(x:`${string}`)=>x?"t":"f"; print(f("")); const h=(x: keyof {0:1,1:2}) => x ? "t":"f"; print(h(0));

//@ 12
const x=0 as number; const o={a:x&&1,b:x||2,c:!x}; print(o.a,o.b,o.c); const y= x || undefined; print(y);

//@ 13
const f=(x:object|0)=>x?"t":"f"; print(f(0)); const u=(x: number | undefined)=> x !== undefined && x; print(u(0)); const z=(b:boolean,n:number)=> b && n ? "t":"f"; print(z(true,0));

//@ 14
let n=0; const f=():{a?:{b():number}}|undefined=>{n++; return undefined}; print(f()?.a?.b(), n);

//@ 15
const o:{a?:{b?:()=>number,c:number}}={a:{c:3}}; print(o.a?.b?.(), o.a?.c, o.a!.b?.() ?? "d");

//@ 16
let k=0; const o=undefined as {[i:number]:number}|undefined; print(o?.[k++],k);

//@ 17
const o={f(){return this.v},v:4} as {f?():number,v:number}; print(o.f?.()); print(o?.["f"]?.());

//@ 18
const o:{a?:{b:{c:number}}}={}; print(o.a?.b.c, (o.a?.b)?.c); print(o.a?.b.c===undefined);

//@ 19
let o:{x:number}|undefined={x:1}; o&&(o.x=5); print(o?.x); o?.x===5&&print("y");

//@ 20
const o:{n?:number}={n:0}; print(o.n?"t":"f", o?.n||"d", o?.n??"d");

//@ 21
const m=new Map<string,()=>number>([["a",()=>1]]); print(m.get("a")?.(), m.get("b")?.());

//@ 22
const arr:Array<{f:()=>void}|undefined>=[undefined]; let c=0; arr[0]?.f(); arr[c++]?.f(); print(c);

//@ 23
{ const f=():number=>g(); function g(){return 1} print(f()); } if(true){ function k(){return 2} print(k()); }

//@ 24
const c=true as boolean; const r=c?undefined:1; print(r); print(c?false:true, c?undefined:"no"); const q=c?(()=>{print("t");return false})():(()=>{print("f");return true})(); print(q);

//@ 25
let a=1; const r=a++?a++:a; print(r,a); const s=(a>5&&a++)||(a<5&&(a+=10)); print(s,a);

//@ 26
let a:number[]|undefined; (a??=[]).push(1); (a??=[]).push(2); print(a.size()); const o:{k?:Record<string,number>}={}; (o.k??={})["z"]??=4; print(o.k!["z"]);

//@ 27
const s:string|undefined="abc" as string|undefined; print(s?.[1], s?.size(), s?.upper().size());

//@ 28
const x:unknown=5; print(typeIs(x,"number")); if(typeIs(x,"number")) print(x+1); print(typeOf(x));

//@ 29
let a:number|undefined=1; const r=[a=undefined,a??5]; print(r[1]); let q=1; const z=(q=2)+(q=3)*q; print(z);

//@ 30
let x:number|undefined=1; const f=()=>{x=undefined}; if(x!==undefined){ f(); print(x) } print(((x as number|undefined) ?? 3)+1);

//@ 31
const s="a"+"b"==="ab"?"y":"n"; print(s, -"5".size(), !("a"==="a") , 1+2+"3"+4*5, "a"+(1+2), "a"+-1);

//@ 32
const f=(n:number)=>{print("f",n);return n}; !f(1); -f(2); f(3)+f(4); [f(5),f(6)]; ({a:f(7)}); void f(8); f(9)===f(10); f(0)&&f(11); f(1)?f(12):f(13); `${f(14)}`; (f(15)); f(16) as unknown; f(17)!; [1][f(0)]; new Set([f(18)]);

//@ 33
let n=0; const o={get(){n++;return {a:[1]}}}; o.get().a; o.get().a[0]; o.get()?.a?.[n++]; print(n); typeIs(n++,"number"); print(n);

//@ 34
const c=false as boolean; const n=0 as number; const o={x:1,...(c&&{y:2}),...(n&&{z:2}),...(!c&&{w:3})} as Record<string,number>; print(o.x,o.y,o.z,o.w);

//@ 35
const u:{a?:number}|undefined=undefined; const o={...u as {a?:number}|undefined}; print(o.a); const q={...(u as {a?:number}|undefined ?? {}),b:1}; print(q.b);

//@ 36
const f=(n:number):number=>n<=1?1:n*f(n-1); print(f(5)); const o={v:1,g:()=>o.v}; print(o.g());

//@ 37
const x=1; function f(){ const g=()=>x; if(true){ const x=5; print(g(),x) } return g() } print(f());

//@ 38
const f=((n:number):number=>n<=1?1:n*f(n-1)); print(f(3)); const g=true?(n:number):number=>n<=1?1:n*g(n-1):undefined as never; print(g(4));

//@ 39
const x={a:1} satisfies {a:number}; print(x.a); const y=<const T,>(v:T)=>v; print(y(3)); let z!:number; print(z);

//@ 40
if((()=>true)()){ print("a") } else if([1].size()>0){ print("b") } let i=0; if(i++>0) print("x"); else if(i++>0) print("y",i); else if(i++>9) print("z"); print(i);

//@ 41
const m=new Map<string,number[]>(); const push=(k:string,v:number)=>{ let l=m.get(k); if(!l) m.set(k,l=[]); l.push(v) }; push("a",1); push("a",2); print(m.get("a")!.size()); (m.get("a")??[]).push(3); print(m.get("a")!.size()); m.get("a")![0]++; print(m.get("a")![0]);

//@ 42
const o={a:1,b:2} as Record<string,number>; const k="a"; delete o[k]; delete o["b"]; print(o.a,o.b); let i=0; const arr=[{x:1 as number|undefined}]; delete arr[i++].x; print(i,arr[0].x); print(delete arr[0].x); const u=undefined as {a?:number}|undefined; delete u?.a; print("ok");

//@ 43
const x=5 as number; const r=x>3&&x<10?x===5?"five":"mid":"out"; print(r); const y=(x>3||x<1)&&!(x===4); print(y); print(!x===false, !!x&&"a");

//@ 44
let s=""; const f=(n:string,v:number)=>{s+=n; return v}; f("a",1)+f("b",2)*f("c",3)-f("d",4); const x=[f("e",1)<f("f",2),f("g",1)&&f("h",0)||f("i",1)]; const o={[f("j",1)]:f("k",2),[f("l",1)]:f("m",2)}; print(s); s=""; const q=[1,2,3]; q[f("a",0)]=f("b",1); q[f("c",0)]+=f("d",1); q[f("e",1)]++; print(s); s=""; ((n:number,m:number)=>n)(f("a",1),f("b",2)); (f("c",1)?f:f)("d",f("e",2)); print(s);

//@ 45
let a=1,b=2; print(a+(b=5)+b, (a=b)+a, a>(a=1)); const g=()=>{a++;return a}; const r={x:a,y:g(),z:a,w:[a,g(),a]}; print(r.x,r.y,r.z,r.w.join(",")); print(a||g(),a&&g(),a??g()); const h=a>100?g():a; print(h);

//@ 46
type S={kind:"a",v:number[]}|{kind:"b",v:string}; const g=(x:S)=>x.kind==="a"?x.v[0]:x.v[0]; print(g({kind:"a",v:[7]}),g({kind:"b",v:"xy"}));

//@ 47
let a=[1,2,3]; const r=a.unorderedRemove(2); print(r,a.join("")); let i=0; a=[1,2,3,4]; a.unorderedRemove(i++); print(a.join(""),i); a.clear(); print(a.size()); const b=[1,2]; (b.size()>1?b:a).push(5); print(b.size());

//@ 48
const o={a:{f(x:number){return x+this.k},k:1}} as {a?:{f?(x:number):number,k:number}}; let i=0; print(o.a?.f?.(i++),i); const n={} as {a?:{f?(x:number):number}}; print(n.a?.f?.(i++),i); const key=()=>{i++;return "f" as const}; print(o.a?.[key()]?.(2),i); print(n.a?.[key()]?.(2),i);

//@ 49
let o:{a:number}|undefined={a:1}; const f=()=>{o=undefined; return 5}; print(o?.a); const g=(x?:number,y?:number)=>print(x,y); g(o?.a,f()); g(f(),o?.a);

//@ 50
let x=0; const f=()=>{x++; return x>1}; print(f()||f()||f(),x); print(f()&&!f(),x); let r:boolean|undefined; r=f()?undefined:true; print(r); r??=f(); print(r,x); const z=(r&&=false); print(z,r); let s:string|undefined; print((s||="q")+(s&&="w"),s);

//@ 51
const o:{n:number,s:string,u?:number}={n:0,s:""}; print(o.n||"a",o.s||"b",o.u??"c",o.n??"d",o.n&&"e",!o.n,!o.s); o.n||=5; o.s&&="x"; o.u??=o.n++; print(o.n,o.s==="",o.u); const a=[0]; let i=0; a[i++]||=7; print(a[0],i); a[--i]&&=(i=3,9); print(a[0],i);

//@ 52
const f=(b:boolean|undefined)=>b??"nil"; print(f(false),f(undefined)); const g=(b?:boolean)=>b||"x"; print(g(false),g(true)); const h=(b?:boolean)=>b===undefined?1:b?2:3; print(h(),h(true),h(false)); const e=(a?:number,b?:number)=>a!==undefined&&b!==undefined&&a+b||-1; print(e(1),e(1,2),e(0,0));

//@ 53
const c=[true,false][1]; const v=c?1:undefined; print(v??"z"); const q=c&&undefined; print(q); const w=(c||undefined)??"n"; print(w); const nested=c?1:!c?undefined:3; print(nested); print((c?undefined:false)===false);

//@ 54
const f=(x:number)=>{ const r= x<0 ? "neg" : x===0 ? "zero" : (()=>{ return "pos" })(); return r }; print(f(-1),f(0),f(1));

//@ 55
let i=0; const a=[1,2,3]; const r=a[i]>0?a[i++]:a[--i]; print(r,i); const o={x:{y:1}}; o.x.y=i>0?o.x.y+1:0; print(o.x.y); const z=i++>0?i++>1?i:"b":"c"; print(z,i);

//@ 56
let a=1; a=a+(()=>{a=10;return 1})(); print(a); const o={v:1}; o.v=o.v+(()=>{o.v=10;return 1})(); print(o.v); o.v+=(()=>{o.v=100;return 1})(); print(o.v); let t="a"; t+=(()=>{t="z";return "b"})(); print(t); let b=true; b=b&&(()=>{b=false;return true})(); print(b);

//@ 57
let v=0; const set=(n:number)=>{v=n;return n}; print(v+set(1)+v*set(2)+v, v<set(3), v===set(3), `${v}${set(5)}${v}`, [v,set(6),v].join(), -v+set(7), !v===(set(0)===0), v||set(8));

//@ 58
let a=1; const fs=[()=>a,()=>++a]; print(fs[0](),fs[1](),fs[0]()); let idx=0; print(fs[idx++](),fs[idx--](),idx); (fs[idx] as ()=>number)(); (idx?fs[0]:fs[1])(); print(a);

//@ 59
const memo=new Map<number,number>(); const fib=(n:number):number=>{ const c=memo.get(n); if(c!==undefined) return c; const r=n<2?n:fib(n-1)+fib(n-2); memo.set(n,r); return r }; print(fib(50)); const deb=(()=>{ let c=0; return {inc:()=>++c,get:()=>c} })(); deb.inc(); deb.inc(); print(deb.get());

//@ 60
//= own: a value of a list or set that may be nothing is `nil`, not an error
//> 0
//> 1
//> 2
//> false
//> true
const f=(x?:number)=>{ if(x) return x }; const a:number[]=[]; a.push(f() as number); print(a.size()); const s=new Set<unknown>(); s.add(f(1)); print(s.size()); a.insert(0,f(2)!); print(a[0]); print(a.includes(f()!)); const m=new Map<string,number>(); m.set("a",f()!); print(m.isEmpty());

//@ 61
//= kept: `idiv` is roblox-ts's
const o={a:{b:1}} as {a?:{b:number}}; o.a!.b=2; (o as {a:{b:number}}).a.b++; print(o.a?.b); print(o?.a!.b, (o.a?.b)!.idiv(1)); delete o?.a?.[("b") as never]; print(o.a?.b);

//@ 62
function f(x:number|string){ if(typeIs(x,"string")) return x.size(); return x+1 } print(f("ab"),f(1)); const v=5 as number|{a:1}; if(typeIs(v,"number")&&v>3) print("ok");

//@ optional spread members
const o: { l?: number[] } = {}; print([...(o.l ?? [])].size()); o.l = [1]; print([...(o.l ?? []), 2].size());

//@ spread undefined coalesce
const l = undefined as number[] | undefined; print([...(l ?? [])].size(), [...(l ?? [1]), 2].join(), [...(l || [4])].join());

//@ spread cond
const c = true as boolean; print([...(c ? [1] : [2]), 3].join(), [...(c ? [1] : [])].join());

//@ unused logical push
const list = [1];
const add = (x: number) => {
	list.includes(x) || list.push(x);
	list.indexOf(x) === -1 && list.push(100);
	list.indexOf(x + 10) === -1 && list.push(x + 10);
};
add(1);
add(2);
add(2);
print(list.join(","));

//@ unused logical spread push
//= allowed: `push` and `unshift` take spreads anywhere
const list = [1];
const more = [2, 3];
more.size() > 1 && list.push(...more);
more.isEmpty() || list.unshift(...more, 9);
print(list.join(","));
let u: number[] | undefined;
u?.push(...more);
u ?? list.push(...more, ...more);
print(list.join(","));

//@ not not
const m = new Map([[1, 2]]);
const l = [1, 2];
print(!(m.size() > 0), !(m.size() === 0), !(l.indexOf(2) >= 0), !!(l.indexOf(3) < 0), !!!(l.size() === 2));
if (!(l.indexOf(9) > -1)) print("no 9");
if (!(l.indexOf(1) > 0)) print("not after first");
print(l.indexOf(2) + 1, l.indexOf(7) + 1, l.indexOf(2) - 1, 1 + l.indexOf(2));

//@ copy with holes undefined
const maybe = (n: number) => (n > 1 ? n : undefined);
const src = [3, 4];
const out = [maybe(5), ...src, maybe(6)];
print(out.size(), out[0], out[3]);
const idx = [...src].indexOf(4) + 1;
print(idx, [...src, 5].size() > 2, [...src].indexOf(5) === -1);

//@ negated and or
const a = [1],
	m = new Map<number, number>();
const f = (p: number | undefined, s: string) => {
	if (!(p && s)) return "falsy";
	if (!(p > 1 || s === "x")) return "small";
	return "ok";
};
print(f(0, "a"), f(1, ""), f(1, "x"), f(1, "a"), f(2, "a"), f(0 / 0, "x"));
print(!(a.size() > 0 && m.size() === 0), !(a.isEmpty() || !m.isEmpty()));

//@ unless else
const list: string[] = ["a"];
const t = (k: string) => {
	list.includes(k) ? undefined : list.push(k);
	list.includes(k + k) ? {} : list.push(k + k);
};
t("a");
t("b");
print(list.join(","));

//@ size and nan literals
const s = new Set<number>();
const z = 0;
print(s.size() > 0, 0 < s.size(), s.size() >= 1, 1 <= s.size(), s.size() !== 0, s.size() === z, s.size() < 1);
s.add(1);
print(s.size() > 0, 0 < s.size(), s.size() >= 1, 1 <= s.size(), s.size() !== 0, s.size() === z, s.size() < 1);
print((s.size() as number) > 0, s.size()! > 0, s.size() > 0 && !(s.size() > 1));

//@ guard clauses
type Player = { name: string; hp: number; team?: string };
function describe(p?: Player) {
	if (!p) return "nobody";
	if (!(p.hp > 0)) return `${p.name} is out`;
	if (!p.team) return `${p.name} is alone`;
	return `${p.name} of ${p.team}`;
}
print(describe(), describe({ name: "a", hp: 0 }), describe({ name: "b", hp: 1 }), describe({ name: "c", hp: 1, team: "" }), describe({ name: "d", hp: 1, team: "red" }));

//@ negate precedence
const f = (a: number, b: number, c: boolean, m: Map<string, number>, l: number[]) => [
	c === !(a === b),
	!(a === b) === c,
	(!(a === b) && c) === !(a !== b),
	!(a === b) ? 1 : 2,
	`${!(a === b)}`,
	c === !(m.size() > 0),
	c !== m.size() > 0,
	(l.indexOf(a) !== -1) === c,
	c === (l.indexOf(a) !== -1),
	!(l.indexOf(a) + 1 === b),
	2 * (l.indexOf(a) + 1),
	(l.indexOf(a) + 1) * 2,
	-(l.indexOf(a) + 1),
	(l.indexOf(a) - 1) ** 2,
	[l.indexOf(a) + 1][0],
	{ a: l.indexOf(a) + 1 }.a,
	tostring(l.indexOf(a) + 1) + (l.indexOf(a) + 1),
	!(m.size() > 0) || !(l.indexOf(a) >= 0),
];
const m = new Map([["a", 1]]);
print(...(f(1, 1, true, m, [5, 1]) as defined[]));
print(...(f(1, 2, false, new Map(), []) as defined[]));

//@ cond hoisted
//= fixed: a function is written before the first statement that may call it
print(run(0, ""), run(1, "a"), run(2, ""));
function run(count: number, name: string) {
	if (count && name) return `both ${label(name)}`;
	if (count || name) return `one ${label(name)}`;
	return "none";
	function label(text: string) { return text || "empty"; }
}

//@ cond as value
const zero = 0; const word: string = ""; const nothing = undefined as number | undefined;
const r1 = zero || word || "last"; const r2 = zero ?? 5; const r3 = nothing ?? zero ?? 7; const r4 = (zero as number) && 5; const r5 = word && "x";
print(r1, r2, r3, r4, `[${r5}]`);

//@ coalesce boolean
function opt(flag?: boolean, other?: boolean) { const v = flag ?? other ?? true; if (flag ?? true) return `${v} yes`; else if (other ?? false) return `${v} other`; return `${v} no`; }
print(opt(), opt(false), opt(true), opt(false, true), opt(undefined, false), opt(false, false));

//@ coalesce statement
let calls = 0; const call = (v?: number) => { calls++; return v; };
let store: number | undefined; let falsy: boolean | undefined = false;
store ?? call(1); falsy ?? call(2); store || call(3); falsy && call(4); store = store ?? call(5); falsy ||= call(6) === 6; store &&= call(7);
print(calls, store, falsy);

//@ coalesce unknown
function show(value: unknown) { const v = value ?? "none"; return v; }
print(show(undefined), show(false), show(0), show("a"));

//@ coalesce generic
function either<T>(a: T | undefined, b: T): T { return a ?? b; }
print(either(false, true), either(undefined, true), either<number>(0, 3), either(undefined, "z"));

//@ chain hoisted
//= fixed: a function is written before the first statement that may call it
const box = make(true); const empty = make(false);
print(box?.get(), empty?.get(), box?.inner?.list[1], empty?.inner?.list[1], box?.inner?.list.size() ?? 0);
function make(full: boolean) { if (!full) return undefined; const self_ = { inner: other(), get: () => self_.inner?.list.join("-") }; return self_; }
function other(): { list: number[] } | undefined { return { list: [1, 2, 3] }; }

//@ chain statement effects
let count = 0; const bump = () => ++count;
const target: { list?: number[]; f?: (n: number) => void } = { list: [] };
target.list?.push(bump()); target.f?.(bump()); (undefined as undefined | number[])?.push(bump());
target.f = (n) => target.list!.push(n * 10); target.f?.(bump());
print(count, target.list!.join());

//@ chain false receiver
interface Flag { v?: boolean | { on: boolean } }
const get = (f?: Flag) => { const v = f?.v; return typeIs(v, "boolean") ? `b${v}` : v?.on; };
print(get(), get({ v: false }), get({ v: true }), get({ v: { on: true } }), get({}));

//@ rest reassigned
function change(...n: number[]) { if (n.size() === 0) n = [7]; return id2(...n); }
function id2(...n: number[]) { return n.join(); }
print(change(), change(1, 2));

//@ optional method assign
interface T { v: number; m?(x: number): number; f?: (x: number) => number } const t: T = { v: 5 }; t.m = function (this: T, x) { return this.v + x; }; t.f = (x) => x * 2; print(t.m(1), t.f(2), t.m?.(3), t.f?.(4));

//@ not optional has
const m: { s?: Set<string> } = {}; if (!m.s?.has("a")) print("none"); m.s = new Set(["a"]); if (!m.s?.has("a")) print("never"); print(!m.s?.has("b"), !!m.s?.has("a"));

//@ nested ternary optional
interface A { b?: { c?: (x: number) => number | undefined } } const g = (a?: A, x = 1) => (a ? (a.b?.c ? (a.b.c(x) ?? -1) : -2) : -3); print(g(), g({}), g({ b: {} }), g({ b: { c: (x) => (x > 1 ? x : undefined) } }), g({ b: { c: (x) => x } }, 5));

//@ odd object
const o = { end: 1, "größe x": 2, nil() { return this.end; }, ä: { local: 3 } }; o.end ??= 5; o.ä.local *= 2; print(o.end, o["größe x"], o.nil(), o.ä.local, o?.ä?.local); const k = "end" as const; print(o[k]);

//@ all lazy
const cache: Record<string, () => number> = {}; let made = 0; const lazy = (k: string, f: () => number) => (cache[k] ??= (() => { let v: number | undefined; return () => (v ??= (made++, f())); })()); const a = lazy("a", () => 0), b = lazy("a", () => 9); print(a(), b(), a(), made); const c = lazy("c", () => a() || 7); print(c(), c(), made);

//@ and or coalesce
let ok: boolean | undefined = true; const p: { f(): number } = { f() { print("f"); return 1 } }; ok && p.f(); ok || print("or"); ok = undefined; ok && p.f(); ok || print("or2"); ok ?? print("nil"); ok = false; ok ?? print("no");

//@ truthiness
function t(n: number, s: string) { n && print("n", n); s && print("s", s); n || print("not n"); s || print("not s"); n && s && print("both"); (n || s) && print("either"); } t(0, ""); t(1, ""); t(0, "a"); t(2, "b"); t(0 / 0, "x");

//@ chain mixed
const f = (n: number) => { print("f", n); return n > 1 }; f(1) && f(2); f(2) && f(3) && f(1) && f(4); f(1) || f(2) || f(3); (f(2) && f(1)) || f(9); f(2) && (f(1) || f(8));

//@ assignments
let a = 1, b = 0; const o: { x?: number } = {}; a > 0 && (b = 5); print(b); a > 5 || (b = 6); print(b); a && b++; print(b); a && (o.x ??= 3); print(o.x); a && (b += 2, a = 0); print(a, b); a === 0 && ([a, b] = [b, a]); print(a, b);

//@ conditional
let i = 0, j = 5; i === 0 ? i++ : j++; print(i, j); i === 0 ? i++ : j++; print(i, j); i > 0 ? (j > 0 ? print("jj") : print("j0")) : print("i0"); i > 0 ? undefined : print("z");

//@ optional
const o: { f?: () => void, l?: number[] } = {}; o.f?.(); o.f = () => print("called"); o.f?.(); o.l && o.l.push(1); o.l ??= []; o.l && o.l.push(1); o.l?.push(2); print(o.l.size()); o.l && o.l.pop(); print(o.l.size()); o.l && o.l.clear(); print(o.l.size());

//@ map set delete
const m = new Map<string, number>(); const s = new Set<number>(); const c = 1 as number; c === 1 && m.set("a", 1); c === 1 && s.add(3); print(m.get("a"), s.has(3)); c === 1 && m.delete("a"); c === 1 && s.delete(3); print(m.get("a"), s.has(3));
const r = c === 1 && m.delete("zz"); print(r); const o: { q?: number } = { q: 1 }; c === 1 && delete o.q; print(o.q);

//@ void
const f = () => { print("f"); return 1 }; void f(); const u = void f(); print(u); void (1 > 2 && f()); void (1 < 2 && f());

//@ not consumed
const x = 5 as number; x > 1; x; x && x; !x; print("done");

//@ nullish order
const log: string[] = []; const n = (v: number | undefined, s: string) => { log.push(s); return v }; n(undefined, "a") ?? n(1, "b") ?? n(2, "c"); n(1, "d") ?? n(2, "e"); print(log.join(","));

//@ early return only functions
//= fixed: a function is written before the first statement that may call it
function f(n: number) { if (n > 0) { return a(n) } return b(n); /* helpers */ function a(x: number): string { return x > 5 ? "big" : b(x) } function b(x: number): string { return x < -5 ? a(9) : "small" } } print(f(9), f(1), f(-1), f(-9));

//@ nested ternary statement
let z = 0; const w = 3 as number; w > 1 ? (w > 2 ? (z = 1) : (z = 2)) : (z = 3); print(z); w > 1 && (w > 2 || (z = 9)); print(z); w > 1 ? z++ : undefined; print(z);

//@ delete and in statement
const o: Record<string, number | undefined> = { a: 1, b: 2 }; const b = true as boolean; b && delete o.a; b ? delete o.b : undefined; print(o.a, o.b); let cnt = 0; b && cnt++, cnt++; print(cnt);

//@ function in if block used later in block
//= fixed: a function is written before the first statement that may call it
if (true as boolean) { go(); const k = 4; function go() { print("go", other()) } print(k); } function other() { return "other" }

//@ number of a field that may be missing or zero
interface Item { count?: number; name?: string; nested?: { size: number } }
const show = ({ count, name, nested }: Item, item: Item) => { print(item.count ? "some" : "none", item.name ? "named" : "nameless", item.nested?.size ? "sized" : "empty", !item.count, count && name && nested ? 1 : 0); };
for (const item of [{}, { count: 0, name: "" }, { count: 2, name: "a", nested: { size: 0 } }, { count: 0 / 0, nested: { size: 1 } }] as Item[]) show(item, item);

//@ position of a value against numbers
const l = [4, 5, 6]; for (const v of [4, 5, 6, 7]) print(l.indexOf(v) > 0, l.indexOf(v) >= 0, l.indexOf(v) === 0, l.indexOf(v) < 1, l.indexOf(v) !== -1, l.indexOf(v) > -1, 0 < l.indexOf(v), l.indexOf(v) <= 0, l.indexOf(v) + 1, l.indexOf(v) - 1 === -2);

//@ size against numbers
for (const s2 of [new Set<number>(), new Set([1]), new Set([1, 2])]) print(s2.size() > 0, s2.size() === 1, s2.size() < 2, s2.size() >= 1, s2.size() !== 0, 0 < s2.size(), 1 < s2.size(), s2.size() ? 1 : 0);

//@ a default of false, and an if after else
//= allowed: names that Luau reserves
const flags: { a?: boolean; b?: boolean } = { b: false };
const ask = (v?: boolean) => { print("asked"); return v; };
print(flags.a ?? false, flags.b ?? false, ask(true) ?? false, ask() ?? ask(false) ?? false, flags.b ?? flags.a ?? true);
const end = (n: number, f?: () => void) => { if (n > 1) print("big"); else f?.(); if (n > 1) print("x"); else { if (n === 1) print("one"); else print("less"); } };
end(1, () => print("f")); end(2); end(0);
