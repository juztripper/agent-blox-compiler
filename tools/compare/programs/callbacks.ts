//@ 1
//= kept: `filter` takes `true` only, and the type lies here
const a=[0,1,"",2] as (number|string)[]; print(a.filter(v=>!!v).size()); print(a.filter(v=>v as unknown as boolean).size());

//@ 2
//= kept: the type `never` can't be tested
const a=[0,1,2]; print(a.some(v=>v===0?0 as never:false as never));

//@ 3
const a=[1,2]; const b=[0,...a,3,...a.map(x=>x*2),...new Set([9])]; print(b.size(),b[0],b[3],b[5],b[6]);

//@ 4
const a:(number[]|undefined)=[1,2]; print(a?.[0], a?.size(), a?.map(x=>x*2)[1]);

//@ 5
const m=new Map<number,number>([[1,1],[2,2],[3,3]]); for(const [k] of m){ if(k===2) m.delete(k) } print(m.size()); m.forEach((v,k)=>print(k,v));

//@ 6
const a=[3,1,2]; const s=a.sort((x,y)=>x<y); print(a.join(","), s===a);

//@ 7
const a=[1,2,3,4]; print(a.reduce((x,y)=>x+y), a.reduce((x,y)=>x+y,10), a.find(x=>x>2), a.findIndex(x=>x>9), a.indexOf(3), a.includes(4), a.indexOf(1,1));

//@ 8
const a=[1,2,3]; print(a.map((v,i,arr)=>v*i+arr.size()).join(","), a.every(v=>v>0), a.some(v=>v>5), a.filter((v,i)=>i>0).join(","));

//@ 9
const a=[1,2,3]; const idx=[0,2]; print(idx.map(i=>a[i]).join(","), a[a.size()-1]); print(a.size()-1);

//@ 10
const [a,b]="x=5".find("=") ; print(a,b); print("a,b,c".split(",").size(), "abc".find("c")[0], "abc".gsub("b","z")[0]); const [m]="k12".match("%d+"); print(m);

//@ 11
const fs:(()=>void)[]=[]; for(let i=0;i<2;i++) for(let j=i;j<2;j++) fs.push(()=>print(i,j)); fs.forEach(f=>f()); let w=0; while(w<2){ const q=w++; fs.push(()=>print("q",q)) } fs[3](); fs[4]();

//@ 12
const fs:(()=>number)[]=[]; for(let i=0,j=0;i<3;i++,j+=i){ fs.push(()=>i*10+j) } print(fs.map(f=>f()).join(","));

//@ 13
const fs:(()=>number)[]=[]; for(let i=0;fs.push(()=>i),i<2;i++){} print(fs.map(f=>f()).join(","));

//@ 14
const id=<T>(x:T)=>x; const c:{d:()=>unknown}=id({d:()=>c}); print(c.d()===c); let k=[1].map(()=>()=>k.size()); print(k[0]());

//@ 15
const a=[1,2,3,4,5,6]; const r=a.filter(x=>x%2===0).map(x=>x*x).reduce((p,c)=>p+c,0); print(r); print(a.map(x=>[x,x+1]).filter(([x,y])=>x>y).size());

//@ 16
//= fixed: a callback that adds to the list only sees the values that were there at the start
const a=[1,2,3]; let c=0; a.forEach(x=>{ if(c++<10) a.push(x) }); print(a.size(),c);

//@ 17
//= fixed: a callback that adds to the list only sees the values that were there at the start
const a=[1,2,3]; const r=a.map(x=>{ if(a.size()<20) a.push(x); return x }); print(r.size());

//@ 18
//= fixed: a callback that adds to the list only sees the values that were there at the start
const a=[1,2,3]; const r=a.filter(x=>{ if(a.size()<20) a.push(x); return true }); print(r.size());

//@ 19
const a=[1,2,3,4]; a.forEach((x,i)=>{ if(x===2) a.remove(i) ; print(x)});

//@ 20
//= kept: a list can't hold `undefined`
function f(x?:number){ if(x) return x; } print(f()); print([1].map(()=>f()).size()); const k=(a:unknown,b:unknown)=>print(a,b); k(f(),1); k(1,f());

//@ 21
const s=new Set(["a"]); for(const x of s){ print(x) } const w=new WeakMap<object,number>(); const key={}; w.set(key,1); print(w.get(key)); const rs:ReadonlySet<number>=new Set([1,2]); print(rs.size(),rs.has(3)); const d=new Set([...s,"b"]); print(d.size()); const e=new Map([...new Map([[1,2]])]); print(e.get(1)); const ff=new Set([1,2,3].map(x=>x%2)); print(ff.size());

//@ 22
print("a".rep(0)==="", "abc".sub(-2), "a,b,,c".split(",").size(), "x".rep(3)+"y", "Abc".lower()+"D".upper(), ("a"+"b").size(), `${"a"}b`.size(), "a%b".gsub("%%","!")[0]); const [x,y]="k=v".match("(%w+)=(%w+)"); print(x,y); for(const [w] of "a b".gmatch("%w+")) print(w); print("abc".find("b")); print(tostring(12).size());

//@ 23
const a=[5,3,8]; a.sort(); print(a.join(",")); print(a.findIndex(x=>x===8),a.find(x=>x===3),a.indexOf(99)===-1, a.indexOf(5)+1, -a.indexOf(5), a[a.indexOf(8)], 2*a.indexOf(8)-1); if(a.indexOf(3)) print("t"); else print("f"); if(a.size()) print("sz"); print(a.isEmpty()||"no", !a.isEmpty());

//@ 24
const a=[1,2,3]; print(a.join(", ")+"!", a.map(x=>x*2).size()===3, a.reduce<string>((p,c)=>p+c,"")); let q=0; a.forEach((x,i)=>{q+=x*i}); print(q); const z=a.forEach(()=>{}); print(z); print([[1,2],[3]].map(([x,y])=>y??x).join("")); print(a.map((x,_,arr)=>arr.size()).join(""));

//@ 25
const a=[1,2,3]; a.map(x=>{ if(x===2) return; print(x) }); const r=a.some(x=>x===2)&&a.every(x=>x>0)?a.filter(x=>x!==2):[]; print(r.size()); const cond=false as boolean; cond&&a.push(9); cond||a.push(10); print(a.size()); const l=cond?a.push(1):a.size(); print(l); const f=()=>a.pop(); print(f(),a.size()); a.pop(); print(a.size()); const g=(x=a.shift())=>x; print(g(),a.size());

//@ 26
const m=new Map<string,number[]>([["a",[1,2]]]); print(m.get("a")?.size(), m.get("b")?.size(), m.get("a")?.[1], m.get("a")?.map(x=>x+1).join("-"), m.get("b")?.map(x=>x+1).join("-")); m.get("a")?.push(3); print(m.get("a")!.size()); print(m.get("a")?.push(4));

//@ 27
const f=(x:number,...cbs:((n:number)=>number)[])=>cbs.reduce((a,c)=>c(a),x); print(f(1,x=>x+1,x=>x*3)); const curry=(a:number)=>(b:number)=>(c:number)=>a+b+c; print(curry(1)(2)(3)); const compose=(...fs:((x:number)=>number)[])=>(x:number)=>fs.reduce((v,g)=>g(v),x); print(compose(x=>x*2,x=>x+1)(5));

//@ 28
let c=0; const m=new Map([["a",1],["b",2]]); m.forEach((v,k)=>{ if(k==="a") m.delete("b"); c++ }); print(c);

//@ 29
const list=[1,2,3]; list.forEach(x=>{ if(x<3) list.push(x*10) }); print(list.size());

//@ 30
//= fixed: values that the callback adds are not visited
const cbs:Array<()=>void>=[]; let n=0; const reg=()=>{ n++; if(n<100000) cbs.push(reg) }; cbs.push(reg); cbs.forEach(cb=>cb()); print(n);

//@ 31
//= fixed: a function is written before the first statement that may call it
const a=[1,2,3]; const b=a.map(String2); function String2(x:number){return `${x}!`} print(b.join());

//@ push while iterating
const l = [1, 2, 3]; l.forEach((x) => { if (x < 3 && l.size() < 6) l.push(x + 10); }); print(l.size());

//@ remove while iterating
const l = [1, 2, 3, 4]; l.forEach((x, i) => { print(x, i); if (x === 1) l.remove(0); }); print(l.size());

//@ reassign list
let l = [1, 2, 3]; l.forEach((x) => { l = [9]; print(x, l.size()); }); print(l.size());

//@ reassign list map
let l = [1, 2, 3]; const m = l.map((x) => { l = []; return x * 2; }); print(m.size(), m[2], l.size());

//@ reassign list third param
let l = [1, 2, 3]; l.forEach((x, i, a) => { l = [9]; print(x, i, a.size()); });

//@ reassign param
print([1, 2, 3].map((x) => { x += 1; return x; })[2], [1, 2].filter((x) => { x = 5; return x > 4; })[0]);

//@ reassign param destructuring
print([1, 2, 3].filter((x) => { [x] = [x + 5]; return x > 6; })[0]);

//@ reassign param object destructuring
print([1, 2, 3].find((x) => { ({ x } = { x: x + 5 }); return x > 6; }));

//@ reassign param postfix value
print([1, 2, 3].filter((x) => x++ > 1)[0]);

//@ reassign param nested fn
print([1, 2, 3].filter((x) => { const f = () => { x = 9; }; f(); return x > 6; })[0]);

//@ reassign param for of
print([1, 2, 3].filter((x) => { for (x of [7, 8]) {} return x === 8; })[0]);

//@ reassign index
print([1, 2, 3].map((x, i) => { i *= 2; return x + i; })[2]);

//@ reassign index for loop
print([1, 2, 3].map((x, i) => { let s = 0; for (; i < 5; i++) s += i; return s; }).join());

//@ early return
print([1, 2, 3].map((x) => { if (x === 2) return 0; return x; }).join());

//@ early return void
[1, 2, 3].forEach((x) => { if (x === 2) return; print(x); });

//@ closure outlives
const fs = [1, 2, 3].map((x, i) => () => x * 10 + i); print(fs.map((f) => f()).join());

//@ closure outlives const local
const fs = [1, 2, 3].map((x) => { let y = x; return () => ++y; }); print(fs[0](), fs[0](), fs[1](), fs[2]());

//@ closure captures counter in loop
const fs = new Array<() => number>(); let n = 0; [1, 2, 3].forEach((x) => { const m = ++n; fs.push(() => m + x + n); }); print(fs.map((f) => f()).join());

//@ recursion
type T = { v: number, c: T[] }; const sum = (t: T): number => { let s = t.v; t.c.forEach((c) => { s += sum(c); }); return s; }; print(sum({ v: 1, c: [{ v: 2, c: [{ v: 3, c: [] }] }, { v: 4, c: [] }] }));

//@ recursion map
type T = { v: number, c: T[] }; function f(t: T): string { return `${t.v}(${t.c.map((c) => f(c)).join("|")})`; } print(f({ v: 1, c: [{ v: 2, c: [{ v: 3, c: [] }] }, { v: 4, c: [] }] }));

//@ this fn param
print([1, 2].map(function (x) { return x + 1; }).join());

//@ this: void
print([1, 2].map(function (this: void, x) { return x + 1; }).join());

//@ named function expr
//= refused noFunctionExpressionName
print([1, 2].map(function named(x) { return x + 1; }).join());

//@ default param
print([1, 2].map((x = 5) => x + 1).join());

//@ default second
print([1, 2].map((x, i = 5) => x + i).join());

//@ default third param unusual
print([1, 2].map((x: number, i: number, a: readonly number[] = [9]) => x + i + a.size()).join());

//@ destructured object
print([{ a: 1, b: 2 }, { a: 3, b: 4 }].map(({ a, b }) => a * b).join());

//@ destructured default
print([{ a: 1 }, { a: undefined }].map(({ a = 7 }: { a?: number }) => a).join());

//@ destructured array
print([[1, 2], [3, 4]].map(([a, b]) => a * b).join());

//@ destructured array hole
print([[1, 2], [3, 4]].map(([, b]) => b).join());

//@ destructured then filter returns item
const r = [{ a: 1 }, { a: 5 }].filter(({ a }) => a > 2); print(r.size(), r[0].a);

//@ destructured find returns item
print([{ a: 1 }, { a: 5 }].find(({ a }) => a > 2)!.a);

//@ destructured nested reassigned
const r = [{ a: 1 }, { a: 5 }].filter(({ a }) => { a += 1; return a > 2; }); print(r.size(), r[0].a);

//@ destructured rename shadows
const a = 100; const r = [{ a: 1 }, { a: 5 }].filter(({ a: b }) => b + a > 102); print(r.size(), r[0].a);

//@ rest
print([1, 2].map((...xs) => xs.size()).join());

//@ rest after
print([1, 2].map((x, ...xs) => xs.size() + x).join());

//@ generics
function f<T extends defined>(l: T[], g: (t: T) => boolean) { return l.filter((x) => g(x)).size(); } print(f([1, 2, 3], (x) => x > 1));

//@ generic arrow
print([1, 2].map(<T,>(x: T) => x).join());

//@ type guard
const l: (number | string)[] = [1, "a", 2]; const n = l.filter((x): x is number => typeIs(x, "number")); print(n.size(), n[1]);

//@ type guard find
const l: (number | string)[] = [1, "a", 2]; print(l.find((x): x is string => typeIs(x, "string")));

//@ throws
const [ok] = pcall(() => [1, 2, 3].map((x) => { if (x === 2) error("x"); return x; })); print(ok);

//@ yields
[1, 2].forEach((x) => { task.wait(); print(x); });

//@ yields coroutine
//= kept: the program asks for something that only Luau has
const co = coroutine.create(() => { [1, 2, 3].forEach((x) => coroutine.yield(x)); }); print(coroutine.resume(co)[1], coroutine.resume(co)[1], coroutine.resume(co)[1]);

//@ ternary filter
print([1, 2, 3, 4].filter((x) => x > 2 ? x === 3 : x === 1).join());

//@ ternary some
print([1, 2, 3, 4].some((x) => x > 2 ? x === 3 : false), [1].every((x) => x > 2 ? true : false));

//@ or filter
print([1, 2, 3, 4].filter((x) => x === 1 || x === 4).join(), [1, 2, 3].filter((x) => x === 1 && x < 4).join());

//@ not filter
print([1, 2, 3, 4].filter((x) => !(x === 1)).join());

//@ undefined boolean
type P = { ok?: boolean }; const l: P[] = [{ ok: true }, {}, { ok: false }]; print(l.filter((x) => x.ok).size(), l.some((x) => x.ok), l.every((x) => x.ok), l.findIndex((x) => x.ok === false), l.filter((x) => x.ok !== true).size());

//@ opt call returning
type P = { f?: () => boolean }; const l: P[] = [{ f: () => true }, {}]; print(l.filter((x) => x.f?.()).size(), l.find((x) => x.f?.() === undefined) === l[1]);

//@ non-boolean truthy
//= kept: `filter` takes `true` only, and the type lies here
print([1, 0, 2].filter((x) => x as unknown as boolean).size(), ["", "a"].filter((x) => !!x).size(), [0, 1].filter((x) => !!x).size());

//@ and mixed non-bool
type P = { n?: number }; const l: P[] = [{ n: 1 }, {}, { n: 5 }]; print(l.filter((x) => (x.n !== undefined && x.n > 2)).size(), l.filter((x) => !!(x.n && x.n > 2)).size());

//@ and expr non bool left
type P = { n?: { v: boolean } }; const l: P[] = [{ n: { v: true } }, {}, { n: { v: false } }]; print(l.filter((x) => x.n && x.n.v).size(), l.some((x) => x.n && x.n.v), l.every((x) => x.n && x.n.v));

//@ coalesce
type P = { ok?: boolean }; const l: P[] = [{ ok: true }, {}, { ok: false }]; print(l.filter((x) => x.ok ?? true).size(), l.every((x) => x.ok ?? true));

//@ void body to map
//= kept: a list can't hold `undefined`
const r = [1, 2].map((x) => { print(x); }); print(r.size());

//@ void expr
[1, 2].forEach((x) => void print(x));

//@ paren expr
[1, 2].forEach((x) => (print(x)));

//@ assignment expr
const o: Record<number, number> = {}; [1, 2].forEach((x) => (o[x] = x * 2)); print(o[2]);

//@ increment expr
let n = 0; [1, 2].forEach(() => n++); [1, 2].forEach((x) => (n += x)); print(n);

//@ map assign expr
let n = 0; print([1, 2].map((x) => (n += x)).join(), n);

//@ logical stmt expr
[1, 2].forEach((x) => x > 1 && print(x)); [1, 2].forEach((x) => { x > 1 && print("b", x); });

//@ ternary stmt expr
[1, 2].forEach((x) => (x > 1 ? print("b", x) : print("s", x)));

//@ paren callee
const f = (x: number) => print(x); const g = undefined as ((x: number) => void) | undefined; [1, 2].forEach((x) => (g ?? f)(x));

//@ paren callee block after stmt
const f = (x: number) => print(x); const g = undefined as ((x: number) => void) | undefined; [1, 2].forEach((x) => { const y = x; (g ?? f)(y); });

//@ optional call
const o: { f?: (n: number) => void } = { f: (n) => print(n) }; [1, 2].forEach((x) => o.f?.(x));

//@ lua tuple items
//= refused noLuaTupleTypeArgument
const r = [1, 2].map((x) => pcall(() => x)); print(r[1][0], r[1][1]);

//@ string call multiple returns
print(["a b"].map((x) => x.gsub("a", "c")[0])[0], ["a1"].map((x) => x.match("%d")[0])[0]);

//@ print arg as last
print(...["a", "b"].map((x) => x.upper()));

//@ map result nil holes
const r = [1, 2, 3].map((x) => x === 2 ? undefined : x); print(r[0], r[1], r[2]);

//@ mapFiltered undefined
print([1, 2, 3].mapFiltered((x) => x === 2 ? undefined : x).join(), [1].mapFiltered((x) => { print(x); return undefined; }).size());

//@ mapFiltered false
print([1, 2, 3].mapFiltered((x) => x === 2 ? false : undefined).size());

//@ mapFiltered optional chain
type P = { a?: { b?: number } }; const l: P[] = [{ a: { b: 1 } }, {}, { a: {} }]; print(l.mapFiltered((x) => x.a?.b).size());

//@ map optional chain
type P = { a?: { b?: number } }; const l: P[] = [{ a: { b: 1 } }, {}, { a: {} }]; const r = l.map((x) => x.a?.b); print(r[0], r[1], r[2]);

//@ find undefined
print([1, 2].find((x) => x > 5), [1, 2].findIndex((x) => x > 5));

//@ compare true
print([1, 2].filter((x) => (x > 1) === true).size(), [1, 2].filter((x) => (x > 1) !== true).size());

//@ comparison chain some/every precedence
const l = [1, 2]; print(l.every((x) => (x > 0) === (x < 5)), l.filter((x) => (x > 1) === (x < 5)).size(), l.every((x) => x > 0 !== x > 5));

//@ includes in filter
const a = [1, 2]; print([1, 2, 3].filter((x) => a.includes(x)).size(), [1, 2, 3].filter((x) => !a.includes(x)).size(), [1, 2, 3].filter((x) => a.indexOf(x) !== -1).size());

//@ set has
const a = new Set([1, 2]); print([1, 2, 3].filter((x) => a.has(x)).size(), [1, 2, 3].filter((x) => !a.has(x)).size());

//@ comma operator refuse
let n = 0; print([1, 2].map((x) => { n += x; return n; }).join());

//@ object literal result
print([1, 2].map((x) => ({ x, y: x + 1 }))[1].y);

//@ nested array result
print([1, 2].map((x) => [x, x + 1])[1][1]);

//@ function result
print([1, 2].map((x) => (y: number) => x + y)[1](5));

//@ template result
print([1, 2].map((x, i) => `${x}:${i}`).join());

//@ cast callbacks
print([1, 2].map(((x) => x + 1) as (x: number) => number).join(), [1, 2].filter(((x) => x > 1)!).join(), [1, 2].map(((x) => x) satisfies (x: number) => number).join());

//@ cast any receiver
const v = [1, 2] as unknown; print((v as number[]).map((x) => x + 1).join(), (v as ReadonlyArray<number>)!.filter((x) => x > 1).join());

//@ if expression as if-statement
const l = [1, 2]; if (l.some((x) => x > 1)) print("y"); else if (l.every((x) => x > 5)) print("z");

//@ while cond
const l = [1, 2, 3]; while (l.some((x) => x > 1)) l.pop(); print(l.size());

//@ do while cond
const l = [1, 2, 3]; do { l.pop(); } while (l.some((x) => x > 1)); print(l.size());

//@ for cond
let c = 0; for (let i = 0; [1, 2, 3].some((x) => x > i); i++) c++; print(c);

//@ short circuit
const l = undefined as number[] | undefined; print(l !== undefined && l.some((x) => x > 1), l?.map((x) => x), l?.filter((x) => x > 0) ?? "none");

//@ optional receiver
const l = [1, 2] as number[] | undefined; print(l?.map((x) => x * 2)?.join(), l?.find((x) => x > 1), l?.filter((x) => x > 1).map((x) => x * 3).join()); l?.forEach((x) => print(x));

//@ mutate outer
let _ = 0; [1, 2, 3].forEach((x) => { _ += x; }); print(_);

//@ mutate outer param
let _ = 0; [1, 2, 3].forEach(() => { _ += 1; }); print(_);

//@ discard = ok
let _: unknown; const l = [1, 2]; l.forEach((x) => { _ = l.includes(x); }); print(_);

//@ error text
function f() { [1].forEach((x) => { if (x === 1) error("bad", 2); }); }
print(pcall(f)[1]);

//@ in-expression temps
const src = () => [{ a: [1, 2] }, { a: [3] }];
src().map(({ a }) => a.map((q) => q + 1)).forEach((l, i) => print(l.join(), i));
((): number[] => { const { a } = src()[0]; return [...a, ...src()[1].a]; })().forEach((l, i) => print(l, i));
for (const z of src().map((s) => s.a.reduce((p, c) => p + c)).filter((n) => n > 0)) print(z);

//@ assign target order
const a: number[] = [0, 0, 0]; let i = 0; a[i] = [1, 2].map((x) => { i++; return x; }).size(); print(a.join(), i); a[i] += [1].map(() => { i = 0; return 5; })[0]; print(a.join(), i);

//@ opt chain key order
let i = 0; const m: { [k: number]: number[] | undefined } = { 0: [7], 1: [8] }; print(m[i]?.[[1].map(() => { i = 1; return 0; })[0]], i);

//@ logical assign
const o: { v?: number } = {}; let k = "v" as "v"; o[k] ??= [1, 2].find((x) => { o.v = 9; return x === 2; }); print(o.v);

//@ heap read order
const o = { v: 1 }; print(o.v, [1].map(() => (o.v = 5))[0], o.v); print(o.v + [1].map(() => (o.v = 7))[0]);

//@ template heap
const o = { v: 1 }; print(`${o.v}-${[1].map(() => (o.v = 5)).join()}-${o.v}`);

//@ method receiver replaced
//= refused expectedMethodGotFunction
let o = { f(n: number) { return n; } }; print(o.f([1].map((x) => { o = { f: (n) => n * 100 }; return x; })[0]));

//@ delete in map foreach
const m = new Map<string, number>([["a", 1], ["b", 2], ["c", 3]]); m.forEach((v, k) => { m.delete(k); }); print(m.size());

//@ set foreach del
const m = new Set<number>([1, 2, 3]); m.forEach((v) => { m.delete(v); }); print(m.size());

//@ labelled closures loop
const fs: (() => number)[] = []; for (let i = 0; i < 3; i++) { [10].forEach((x) => { i += 0; fs.push(() => i + x); }); } print(fs.map((f) => f()).join());

//@ enum in callback
enum E { A, B } print([E.A, E.B].map((e) => E[e]).join());

//@ const enum
const enum E { A = 3, B } print([1].map(() => E.B).join());

//@ destruct assign
let a = 1, b = 2; [a, b] = [b, [1].map((x) => { b = 50; return x + a; })[0]]; print(a, b);

//@ object spread order
const o = { v: 1 }; const r = { x: o.v, ...o, y: [1].map(() => (o.v = 3))[0], z: o.v }; print(r.x, r.v, r.y, r.z);

//@ gettext
const _ = (s: string) => "T:" + s; ["a", "b"].forEach((x) => print(_(x)));

//@ namespace-like import
const _ = { double: (n: number) => n * 2 }; print([1, 2].some((x) => _.double(x) === 4));

//@ map entries forEach key unused
const _ = "q"; new Map<string, number>([["a", 1]]).forEach((v) => print(_, v));

//@ level2
function check(l: number[]) { l.forEach((x) => { if (x < 0) error("negative", 2); }); }
function caller() { check([-1]); }
print(pcall(caller)[1]);

//@ traceback
//= kept: the program asks for something that only Luau has
function check(l: number[]) { l.forEach((x) => { if (x < 0) print(debug.info(1, "l")[0], debug.info(2, "l")[0]); }); }
check([-1]);

//@ hot nested closure upvalue
const out: string[] = []; ["a", "b"].forEach((name, i) => { [1, 2].forEach((lvl) => { task.spawn(() => { task.wait(); out.push(name + i + lvl); }); }); }); task.wait(0.05); print(out.join("|"));

//@ yield in callback mutating outer list during yield
//= fixed: values that are added while the callback waits are not visited
const l = [1, 2, 3]; task.delay(0.01, () => l.push(9)); let s = ""; l.forEach((x) => { task.wait(0.02); s += x; }); print(s);

//@ generic function item type map
function pick<T extends { id: string }>(l: T[], id: string): T | undefined { return l.find((x) => x.id === id); } print(pick([{ id: "a" }, { id: "b" }], "b")?.id);

//@ find false or undefined items
print([false, true].find((x) => !x), [false].some((x) => x), [false, false].findIndex((x) => x === false));

//@ callback returns call w multiple values
//= kept: a list can't hold `undefined`
print([ "abc", "de" ].map((s) => s.find("b")[0]).size(), ["x1"].map((s) => string.gsub(s, "x", "y")[0]).join());

//@ callback returns luatuple into forEach/print
//= refused noLuaTupleTypeArgument
const t = ["x1"].map((s) => string.gsub(s, "x", "y")); print(t[0][0], t[0][1]);

//@ void assertion
[1].forEach((x) => assert(x === 1)); [1].forEach((x) => void x); [[1]].forEach((x) => x.pop()); [[1]].forEach((x) => delete (x as unknown as { a?: 1 }).a);
print("ok");

//@ ts satisfies / nonnull
print([1, 2].map(((x) => x * 2) satisfies (x: number) => number).join("|"), [1, 2]!.filter(((x) => x > 1) as (x: number) => boolean).size());

//@ template key
print([1, 2].map((x) => `${x}:${[3].map((y) => `${x + y}`).join()}`).join("|"));

//@ nested ternaries w find
const q = [1, 2, 3]; print(q.some((x) => x > 2) ? q.find((x) => x > 1) : q.findIndex((x) => x === 0), q.every((x) => x > 0) && q.map((x) => x).size() || 0);

//@ comments
print([1, 2].map((x) => {
	// lead ]] --[[ 
	const y = x; /* [[ ]] */
	return y; // trail
	// end
}).join("|"));

//@ object method self
const o = { k: 3, r(l: number[]) { return l.filter((x) => x < this.k).size(); } }; print(o.r([1, 2, 5]));

//@ iteration order after clone
const l: number[] = []; for (let i = 5; i >= 0; i--) l[i] = i; let s = ""; for (const v of [...l]) s += v; [...l].forEach((v) => { s += v; }); print(s);

//@ 158
function run(list: number[], k: number) {
	const a = list.map((x) => x * k);
	const b = list.filter((x) => x > k);
	let s = 0; list.forEach((x, i) => { s += x * i; });
	const f = list.find((x) => x === 1000);
	return a.size() + b.size() + s + (f ?? 0);
}
function run2(list: number[], k: number) { return list.filter((x) => { const y = x * 2 + k; const z = y - x; return z > 3 && y < 1000 || z === k; }).size(); }
function run3(list: number[], k: number) { return list.map((x) => { let y = 0; for (let i = 0; i < 4; i++) y += x * i; return y; }).size(); }
print(run([1],1),run2([1],1),run3([1],1));

//@ spread chained macros
const l = [3, 1, 2]; print([...l].sort((a, b) => a < b).join(), l.join(), [...l].map((x) => x + 1).join(), [...l].size(), [...l].push(3));

//@ spread pop
const l = [3, 1, 2]; const c = [...l]; c.pop(); print(c.size(), l.size()); [...l].forEach((x) => l.push(x)); print(l.size());

//@ spread of filter
const l = [1, 2, 3]; print([...l.filter((x) => x > 1), ...l.map((x) => x * 2)].join(), [...l.map((x) => x + 1)].size());

//@ nested same name
const l = [[1, 2], [3]]; print(l.map((x) => x.map((x) => x * 2)).map((x) => x.join("+")).join());

//@ nested filter some shadow
const a = [1, 2, 3]; const b = [2, 3]; print(a.filter((x) => b.some((y) => y === x)).join(), a.filter((x) => b.some((x) => x === 2)).join(), a.filter((x) => !b.some((b) => b === x)).join());

//@ nested find inside map
const a = [{ id: 1, k: "a" }, { id: 2, k: "b" }]; print([2, 1, 3].map((id) => a.find((x) => x.id === id)?.k ?? "none").join());

//@ nested index names
const g = [[1, 2], [3, 4]]; const out = new Array<string>(); g.forEach((row, i) => row.forEach((c, j) => out.push(`${i}${j}${c}`))); print(out.join()); g.forEach((row, i) => row.forEach((c, i) => print(i, c)));

//@ nested triple closures
const g = [[1, 2], [3, 4]]; const fs = new Array<() => string>(); g.forEach((row, i) => row.forEach((c, j) => fs.push(() => `${i}${j}${c}`))); print(fs.map((f) => f()).join());

//@ param equals receiver
const item = [1, 2]; print(item.map((item) => item + 1).join(), item.filter((item) => item > 1).join(), item.find((item) => item > 1), item.some((item) => item > 1)); item.forEach((item) => print(item));

//@ param equals receiver prop
const x = { x: [1, 2] }; print(x.x.map((x) => x + 1).join(), x.x.filter((x) => x > 1).join());

//@ index equals receiver
const i = [5, 6]; print(i.map((v, i) => v + i).join(), i.filter((v, i) => i > 0).join());

//@ param named global used by appended code
//= allowed: names that Luau reserves or can't have are renamed
[1, 2].forEach((tostring) => print(`${tostring}`)); print([true, false].map((tostring) => [tostring].join()).join());

//@ param keyword
print([1, 2].map((v, k) => v + k).join());

//@ param luau keyword
print([1, 2].map((nil_) => nil_).join());

//@ body fn decl
print([1, 2].map((x) => { function f(n: number): number { return n > 0 ? f(n - 1) + 1 : x; } return f(3); }).join());

//@ body loops
print([1, 2].map((x) => { let s = 0; for (let i = 0; i < x; i++) { if (i === 0) continue; s += i; } return s; }).join());

//@ body while break
print([1, 2].map((x) => { let s = 0; while (true) { s += x; if (s > 3) break; } return s; }).join());

//@ inline inside for with continue
let s = 0; for (let i = 0; i < 3; i++) { const l = [i, 1]; if (l.every((x) => x === 1)) continue; l.forEach((x) => { s += x; }); } print(s);

//@ inline in for incrementor closures
const fs = new Array<() => number>(); for (let i = 0; i < 3; i++) { [1, 2].forEach((x) => fs.push(() => i * x)); } print(fs.map((f) => f()).join());

//@ inline modifies outer loop var
let c = 0; for (let i = 0; i < 6; i++) { [1].forEach((x) => { i += x; }); c++; } print(c);

//@ outer const after
const f = () => [1, 2].map((x) => x * k).join(); const k = 4; print(f());

//@ inline modify outer in args order
let n = 0; const f = (a: number, b: number, c: number) => print(a, b, c); f(n, [1, 2].map((x) => (n += x)).size(), n); f(n, [1].filter((x) => { n++; return true; }).size(), n);

//@ inline order binary
let n = 1; print(n + [1, 2].map((x) => (n += x)).size() + n); print(n * ([1].some(() => { n = 100; return true; }) ? 1 : 0) + n);

//@ inline order template
let n = 1; print(`${n}${[1].map((x) => (n += x)).join()}${n}`);

//@ inline order object
let n = 1; const o = { a: n, b: [1].map((x) => (n += x)), c: n }; print(o.a, o.b[0], o.c);

//@ inline order receiver side effect
let n = 0; const g = () => { n++; print("g"); return [1, 2, 3]; }; print(g().map((x) => x + n).join(), g().filter((x) => x > n).size(), g().some((x) => x === n), n);

//@ receiver getter chain
let n = 0; const o = { get: () => { n++; return { l: [1, 2] }; } }; print(o.get().l.map((x) => x).size(), o.get().l.find((x) => x > 1), n);

//@ receiver index side effect
let n = 0; const o = [[1], [2, 3]]; print(o[n++].map((x) => x).size(), o[n++].filter((x) => x > 2).size(), n);

//@ receiver mutated prop in callback
const o = { l: [1, 2, 3] }; const r = o.l.map((x) => { o.l = [0]; return x; }); print(r.size(), o.l.size()); o.l = [1, 2, 3]; o.l.forEach((x) => { o.l = []; print(x); });

//@ receiver push result
//= fixed: a callback that adds to the list only sees the values that were there at the start
const r = [1, 2]; const r2 = r.filter((x) => { if (r.size() < 50) r.push(9); return r.size() < 5; }); print(r2.size() > 0, r.size());

//@ object method this
const o = { k: 3, go() { return [1, 2].map((x) => x * this.k).join(); } }; print(o.go());

//@ big callback not inlined
const l = [1, 2]; let s = 0; l.forEach((x, i) => { s += x * 0 + i; s += x * 1 + i; s += x * 2 + i; s += x * 3 + i; s += x * 4 + i; s += x * 5 + i; s += x * 6 + i; s += x * 7 + i; s += x * 8 + i; s += x * 9 + i; s += x * 10 + i; s += x * 11 + i; s += x * 12 + i; s += x * 13 + i; s += x * 14 + i; s += x * 15 + i; s += x * 16 + i; s += x * 17 + i; s += x * 18 + i; s += x * 19 + i; }); print(s, l.map((x, i, a) => { s += x * 0 + i; s += x * 1 + i; s += x * 2 + i; s += x * 3 + i; s += x * 4 + i; s += x * 5 + i; s += x * 6 + i; s += x * 7 + i; s += x * 8 + i; s += x * 9 + i; s += x * 10 + i; s += x * 11 + i; s += x * 12 + i; s += x * 13 + i; s += x * 14 + i; s += x * 15 + i; s += x * 16 + i; s += x * 17 + i; s += x * 18 + i; s += x * 19 + i; return s + a.size(); }).join());

//@ big callback 1 arg reassign
const l = [1, 2]; let s = 0; print(l.filter((x) => { s += x * 0; s += x * 1; s += x * 2; s += x * 3; s += x * 4; s += x * 5; s += x * 6; s += x * 7; s += x * 8; s += x * 9; s += x * 10; s += x * 11; s += x * 12; s += x * 13; s += x * 14; s += x * 15; s += x * 16; s += x * 17; s += x * 18; s += x * 19; x += 1; return x > 2; }).join(), l.find((x) => { s += x * 0; s += x * 1; s += x * 2; s += x * 3; s += x * 4; s += x * 5; s += x * 6; s += x * 7; s += x * 8; s += x * 9; s += x * 10; s += x * 11; s += x * 12; s += x * 13; s += x * 14; s += x * 15; s += x * 16; s += x * 17; s += x * 18; s += x * 19; if (x === 2) return true; return false; }), s);

//@ big callback no arg
const l = [1, 2]; let s = 0; l.forEach(() => { s += 0; s += 1; s += 2; s += 3; s += 4; s += 5; s += 6; s += 7; s += 8; s += 9; s += 10; s += 11; s += 12; s += 13; s += 14; s += 15; s += 16; s += 17; s += 18; s += 19; }); print(s); new Map([["a", 1]]).forEach((v, k, m) => { s += 0; s += 1; s += 2; s += 3; s += 4; s += 5; s += 6; s += 7; s += 8; s += 9; s += 10; s += 11; s += 12; s += 13; s += 14; s += 15; s += 16; s += 17; s += 18; s += 19; print(v, k, m.size()); }); new Set(["a"]).forEach((v, v2, m) => print(v, v2, m.size())); new Set(["a"]).forEach((v, v2) => print(v, v2));

//@ callback passed by name
const f = (...a: unknown[]) => a.size(); const l = [1]; print(l.map(f)[0], l.map((...a) => f(...a))[0]); function g(x: number, i = 9, q?: readonly number[]) { return x + i + (q ? q.size() : 100); } print(l.map(g)[0], l.map((x) => g(x))[0], l.map((x, i) => g(x, i))[0]);

//@ callback IIFE
let n = 0; print([1, 2].map((() => { n++; return (x: number) => x + n; })()).join(), n);

//@ callback error message line
const [ok, e] = pcall(() => [1].forEach((x) => { const o = undefined as unknown as { a: { b: number } }; print(o.a.b); })); print(ok);

//@ error level 2
const chk = (l: number[]) => { l.forEach((x) => { if (x > 1) error("bad", 2); }); }; const [ok, e] = pcall(() => chk([1, 2])); print(ok);

//@ param default inline
function f(l: number[], m = l.map((x) => x * 2), k = m.some((x) => x > 3)) { return m.join() + tostring(k); } print(f([1, 2]));

//@ receiver string split/api
print("a,b".split(",").map((s) => s.upper()).join("-"), "ab".size());

//@ frozen list
//= kept: the program asks for something that only Luau has
const l = table.freeze([1, 2]) as readonly number[]; print(l.map((x) => x + 1).join(), l.filter((x) => x > 1).join());

//@ map mutate while iterate
const m = new Map<string, number>([["a", 1], ["b", 2]]); m.forEach((v, k) => { m.delete(k); }); print(m.size()); m.set("a", 1); m.forEach((v, k) => m.set(k, v + 1)); m.forEach((v, k) => { m.set(k, v * 5); }); print(m.get("a"));

//@ set add delete results
const s = new Set([1, 2]); const t = new Set<number>(); s.forEach((v) => t.add(v)); s.forEach((v) => s.delete(v)); print(s.size(), t.size()); [1, 2].forEach((x) => t.delete(x)); print(t.size());

//@ push pop as last expr
//= kept: a list can't hold `undefined`
const o = new Array<number>(); [1, 2, 3].forEach((x) => o.push(x)); [1].forEach(() => o.pop()); print(o.map(() => o.pop()).size(), o.size());

//@ map reassign key
const m = new Map([["a", 1]]); m.forEach((v, k) => { k += "z"; v += 1; print(k, v); }); new Set(["q"]).forEach((v) => { v += "1"; print(v); });

//@ map destructured
const m = new Map([["a", { p: 1, q: [2, 3] }]]); m.forEach(({ p, q: [r, s] }, k) => print(p, r, s, k)); m.forEach(({ p = 5 }, k = "z") => print(p, k));

//@ weakmap readonly
const m: ReadonlyMap<string, number> = new Map([["a", 1]]); m.forEach((v) => print(v)); const w = new WeakMap<object, number>(); const s: ReadonlySet<number> = new Set([4]); s.forEach((x) => print(x));

//@ used forEach result
const r = [1].forEach((x) => print(x)); print(r); const f = () => [1].forEach((x) => print(x)); print(f());

//@ while true infinite
const r = [1, 2].map((x) => { do { x--; } while (x > 0); return x; }); print(r.join());

//@ compound member of param
const l = [{ a: 1 }, { a: 2 }]; l.forEach((x) => x.a++); l.forEach((x) => { x.a *= 2; }); l.forEach((x) => delete (x as { a?: number }).a); print(l.map((x) => x.a)[0], l.size());

//@ optional default boolean ret
const l = [1, 2, 3]; const g = (n: number): boolean | undefined => n > 2 ? undefined : n > 1; print(l.filter((x) => g(x)).join(), l.every((x) => g(x)), l.some((x) => g(x) === undefined), l.findIndex((x) => g(x)));

//@ underscore program name
const _ = 5;
for (let i = 0; i < 2; i++) {
	[1, 2].forEach((x) => print(_ + x + i));
	for (const [, v] of new Map([["a", 1]])) print(v, _);
}

//@ hoisted helper in callback
//= fixed: a function is written before the first statement that may call it
print(run([1, 2, 3]));
function run(list: number[]) {
	return list.filter((x) => isOdd(x)).map((x) => twice(x)).join(",");
}
function twice(x: number) {
	return x * 2;
}
function isOdd(x: number) {
	return x % 2 === 1;
}

//@ hoisted below return with callback
//= fixed: a function is written before the first statement that may call it
function outer(list: number[]) {
	const total = sum();
	return total + list.size();
	function sum() {
		let n = 0;
		list.forEach((x) => (n += x));
		return n;
	}
}
print(outer([1, 2, 3]));

//@ const fn and callback
const isEven = (x: number) => x % 2 === 0;
const evens = (list: ReadonlyArray<number>) => list.filter(isEven);
const evens2 = (list: ReadonlyArray<number>) => list.filter((x) => isEven(x));
print(evens([1, 2, 3, 4]).join(","), evens2([1, 2, 3, 4]).join(","));

//@ recursive const fn in cb
type Tree = { v: number; c: Tree[] };
const depth = (t: Tree): number => 1 + t.c.map((c) => depth(c)).reduce((a, b) => math.max(a, b), 0);
const sum = (t: Tree): number => {
	let s = t.v;
	t.c.forEach((c) => (s += sum(c)));
	return s;
};
const t: Tree = { v: 1, c: [{ v: 2, c: [] }, { v: 3, c: [{ v: 4, c: [] }] }] };
print(depth(t), sum(t));

//@ forEach push self
//= fixed: a callback that adds to the list only sees the values that were there at the start
const list = [1, 2, 3];
list.forEach((x) => list.size() < 50 && list.push(x * 10));
print(list.join(","));
list.forEach((x, i) => i < 2 && list.push(x));
print(list.join(","));
print(list.map((x) => (list.size() < 90 && list.push(0), x)).size(), list.size());

//@ forEach insert loop
//= fixed: a callback that adds to the list only sees the values that were there at the start
const list = [1, 2, 3];
let total = 0;
list.forEach((x) => {
	for (let i = 0; i < x; i++) {
		if (i === 1) continue;
		list.insert(list.size(), i);
	}
	total += x;
});
print(list.join(","), total);

//@ capture loop and inlined
const fns: Array<() => string> = [];
for (let i = 0; i < 3; i++) {
	if (i === 1) continue;
	[1, 2].forEach((x) => fns.push(() => `${i}${x}`));
}
print(fns.map((f) => f()).join(","));

//@ capture loop written
const fns: Array<() => string> = [];
for (let i = 0; i < 6; i++) {
	if (i === 1) i++;
	[1, 2].forEach((x) => fns.push(() => `${i}${x}`));
	if (i % 2 === 0) continue;
	i += 1;
}
print(fns.map((f) => f()).join(","));

//@ void and ternary
const log: number[] = [];
const g = (n: number) => log.push(n);
void g(1);
true ? g(2) : g(3);
(g(4), g(5));
void (log.size() > 4 && g(6));
void [1, 2].forEach((x) => g(x * 7));
print(log.join(","));

//@ label free nested loops
const grid = [
	[1, 2, 3],
	[4, 5, 6],
];
let hits = 0;
for (let y = 0; y < grid.size(); y++) {
	const row = grid[y]!;
	for (let x = 0; x < row.size(); x++) {
		if (row[x]! % 2 === 0) continue;
		hits += row.filter((v) => v > row[x]!).size();
	}
	if (hits > 2) break;
}
print(hits);

//@ early return cb in loop
let s = 0;
for (let i = 0; i < 3; i++) {
	[1, 2, 3].forEach((x) => {
		if (x === i) return;
		s += x;
	});
	if (s > 6) continue;
	s += 100;
}
print(s);

//@ copy forEach push
//= allowed: `push` and `unshift` take spreads anywhere
const list = [1, 2];
[...list].forEach((x) => list.push(x + 1));
print(list.join(","));
const other = [...list, 9].filter((x) => x > 1);
other.forEach((x) => list.push(...other));
print(list.size(), other.size());

//@ hoisted fn uses loop
main();
function main() {
	for (let i = 0; i < 3; i++) {
		if (skip(i)) continue;
		print("i", i);
	}
	function skip(n: number) {
		return blocked.has(n);
	}
	const list = [1, 2].map((x) => add(x, 1));
	print(list.join(","));
	function add(a: number, b: number) {
		return a + b;
	}
}
var2();
function var2() {
	print("var2");
}
declare const blocked2: undefined;
const blocked = new Set([1]);

//@ hoisted const capture
//= fixed: a function is written before the first statement that may call it
const get = () => value();
print(get());
function value() {
	return [1, 2, 3].filter((x) => x > low()).size();
}
function low() {
	return 1;
}

//@ optional chain unused
//= allowed: `push` and `unshift` take spreads anywhere
type O = { f?: (n: number) => number; list?: number[] };
const log: number[] = [];
const o: O = { f: (n) => log.push(n), list: [1] },
	e: O = {};
o.f?.(1);
e.f?.(2);
o.list?.push(...[2, 3]);
e.list?.push(...[2, 3]);
o.list && o.list.forEach((x) => log.push(x));
e.list?.forEach((x) => log.push(x));
o.list?.size() === 3 && log.push(100);
print(log.join(","), o.list?.indexOf(3) !== -1, (e.list?.indexOf(3) ?? -5) === -5);

//@ destructure defaults cb
const { a = [1, 2].map((x) => x * 2), b: { c = 5 } = {} } = {} as { a?: number[]; b?: { c?: number } };
print(a.join(","), c);
const [first, , third = first + 1] = [...a];
print(first, third);
function f([x, ...rest]: number[], { n = rest.size() } = {} as { n?: number }) {
	return rest.filter((r) => r > x!).size() + n;
}
print(f([1, 2, 0, 5]), f([1, 2], { n: 10 }));

//@ nested cb names
const list = [1, 2];
const out = list.map((v) => list.map((k) => list.filter((i) => i !== v && i !== k).size()).join("")).join("|");
print(out);
const k = 7;
list.forEach((v, i) => list.forEach((w, j) => print(v, i, w, j, k)));

//@ reduce and spread
//= allowed: `push` and `unshift` take spreads anywhere
const lists = [[1, 2], [3], []];
const flat: number[] = [];
lists.forEach((l) => flat.push(...l));
print(flat.join(","));
print(lists.reduce((acc, l) => [...acc, ...l], [] as number[]).join(","));
let grown = [...flat];
for (let i = 0; i < 2; i++) grown = [...grown, i, ...grown];
print(grown.join(","));

//@ sort and find
const list = [3, 1, 2];
const sorted = [...list].sort((a, b) => a < b);
print(sorted.join(","), list.join(","), sorted.find((x) => x > 1), sorted.findIndex((x) => x > 5) === -1);
sorted.findIndex((x) => x === 2) !== -1 && print("has 2");
print(list.every((x) => !(x === 0)), list.some((x) => !(x !== 3)));

//@ loop index in filter
const list = [3, 1, 2];
for (let i = 0; i < list.size(); i++) {
	const larger = list.filter((x) => x > list[i]!);
	const after = list.filter((_, j) => j > i);
	print(i, larger.join(","), after.join(","));
}

//@ loop index kept by inner
const list = [3, 1, 2];
const fns: Array<() => number> = [];
for (let i = 0; i < list.size(); i++) {
	list.forEach((x) => fns.push(() => x * 10 + i));
	list.forEach((x) => x > i && fns.push(() => i));
}
print(fns.map((f) => f()).join(","));

//@ loop index written in callback
const list = [1, 2, 3];
let rounds = 0;
for (let i = 0; i < 10; i++) {
	list.forEach((x) => (i += x));
	rounds++;
}
print(rounds);

//@ loop index reduce sort
const lists = [
	[3, 1],
	[2, 5, 4],
];
for (let i = 0; i < lists.size(); i++) {
	const l = lists[i]!;
	print(l.reduce((a, b) => a + b * (i + 1), 0), l.some((x) => x === i + 1), l.every((x) => x > i));
	if (l.findIndex((x) => x === i + 1) === -1) continue;
	print("has", i + 1);
}

//@ forEach body kinds
const log: string[] = [];
let n = 0;
const list = [1, 2, 3];
const f = (x: number) => {
	log.push(`f${x}`);
	return x > 1;
};
list.forEach((x) => f(x) && f(x + 10));
list.forEach((x) => f(x) || f(x + 20));
list.forEach((x) => (f(x) ? f(x + 30) : (n += x)));
list.forEach((x) => (n += x));
list.forEach((x) => n++);
list.forEach((x) => (x > 2 ? undefined : f(100)));
list.forEach((x) => void f(x));
list.forEach((x) => (f(1), f(2)));
list.forEach((x) => [x]);
list.forEach((x) => ({ x }));
list.forEach((x) => x);
list.forEach(() => {});
print(log.join(","), n);

//@ forEach body optional
type O = { f?: (x: number) => number };
const os: O[] = [{ f: (x) => (print("o", x), x) }, {}];
os.forEach((o, i) => o.f?.(i));
os.forEach((o) => o.f && o.f(5));
const m = new Map<string, O>([["a", os[0]!]]);
m.forEach((o, k) => o.f?.(k.size()) ?? print("none"));

//@ forEach delete set
const m = new Map([
	["a", 1],
	["b", 2],
]);
const s = new Set(["a", "b", "c"]);
[...m].forEach(([k, v]) => v > 1 && m.delete(k));
["a", "b"].forEach((k) => s.delete(k));
["z"].forEach((k) => s.add(k));
["z"].forEach((k) => m.set(k, 9));
print(m.size(), s.size(), m.has("a"), m.has("b"), s.has("z"), m.get("z"));

//@ forEach pop shift
const stack = [1, 2, 3, 4, 5];
const out: Array<number | undefined> = [];
[1, 2].forEach(() => stack.pop());
[1].forEach(() => stack.shift());
[1].forEach((i) => stack.remove(i));
[1].forEach((i) => stack.unorderedRemove(0));
print(stack.size());

//@ const fn expression body push
const list: number[] = [];
const add = (x: number) => list.push(x);
const addAll = (...xs: number[]) => xs.forEach((x) => add(x));
print(add(5), addAll(1, 2) === undefined, list.join(","));

//@ hoisted with loop copy
//= fixed: a variable named like the loop's stays out of the counter
const fns: Array<() => string> = [];
for (let i = 0; i < 3; i++) {
	if (i === 1) continue;
	fns.push(name);
	function name() {
		return `n${i}`;
	}
}
print(fns.map((f) => f()).join(","));

//@ do while shadow
//= fixed: `continue` in a `do … while` whose condition needs statements
let x = 0;
do {
	const x2 = x;
	if (x2 === 1) {
		x += 2;
		continue;
	}
	const y = [1, 2].map((v) => v + x2);
	x += y.size() - 1;
} while (x++ < 6 && [1, 2].some((v) => v + x > 3));
print(x);

//@ grid search
const grid = ["#..#", "....", "#.##"].map((row) => {
	const cells: string[] = [];
	for (const [c] of row.gmatch(".")) cells.push(c as string);
	return cells;
});
print("skip gmatch in node");

//@ cooldowns
//= fixed: `continue` in a `do … while` whose condition needs statements
const cooldowns = new Map<string, number>([
	["a", 3],
	["b", 1],
]);
let tick = 0;
do {
	tick++;
	cooldowns.forEach((left, id) => (left <= 1 ? cooldowns.delete(id) : cooldowns.set(id, left - 1)));
	if (tick === 2) continue;
	print(tick, cooldowns.size());
} while (cooldowns.size() > 0);
print(tick);

//@ sum of nested spreads
const parts = [[1, 2], [3], []] as number[][];
const all = [0, ...parts[0], ...parts[1], ...[...parts[0], ...parts[1]].map((x) => x * 10), 99];
print(all.join(","), [...all].filter((x) => x > 5).size());
const pairs2 = parts.map((p, i) => [i, ...p]);
print(pairs2.map((p) => p.join("-")).join("|"));

//@ closures over cb params
const makers = [1, 2, 3].map((x) => () => x * x);
const adders: Array<(n: number) => number> = [];
[10, 20].forEach((base, i) => adders.push((n) => base + i + n));
print(makers.map((m) => m()).join(","), adders.map((a) => a(1)).join(","));

//@ mutating param cb
const out = [1, 2, 3].map((x) => {
	x += 1;
	return x * 2;
});
let last = 0;
[1, 2, 3].forEach((x) => {
	last = x++;
	last += x;
});
print(out.join(","), last);

//@ early exits
function first(list: number[], limit: number) {
	for (const x of list) {
		if (x > limit) return x;
		if (x === 0) break;
	}
	return list.find((x) => x > limit * 2) ?? -1;
}
print(first([1, 5, 9], 4), first([0, 5, 9], 4), first([], 1));

//@ else if unused
const log: string[] = [];
const t = (s: string, v: boolean) => (log.push(s), v);
[1, 2, 3, 4].forEach((x) => (x === 1 ? log.push("one") : x === 2 ? log.push("two") : t("t", x > 3) && log.push("more")));
for (const x of [1, 2, 3]) x === 1 ? log.push("a") : x === 2 && log.push("b");
print(log.join(" "));

//@ object methods
const counter = {
	n: 0,
	log: [] as number[],
	inc(by = 1) {
		this.n += by;
		this.log.push(this.n);
		return this;
	},
	run: (list: number[]) => list.forEach((x) => counter.inc(x)),
};
counter.inc().inc(5);
counter.run([1, 2]);
print(counter.n, counter.log.join(","));

//@ destructured callback params
//= allowed: `push` and `unshift` take spreads anywhere
const entries: Array<[string, { hp: number; tags?: string[] }]> = [
	["a", { hp: 1 }],
	["b", { hp: 5, tags: ["x", "y"] }],
];
const out: string[] = [];
entries.forEach(([name, { hp, tags = [] }]) => hp > 2 && out.push(name, ...tags));
entries.forEach(([, { hp }], i) => out.push(`${i}:${hp}`));
print(out.join(" "), entries.map(([n]) => n).join(""), entries.some(([, { tags }]) => !(tags === undefined)));

//@ rest and spread calls
//= refused noPrecedingSpreadElement
const sum = (...ns: number[]) => ns.reduce((a, b) => a + b, 0);
const wrap = (...ns: number[]) => sum(...ns.map((n) => n * 2), ...[1]) as number;
print("unsupported order");

//@ rest and spread calls2
//= refused noPrecedingSpreadElement
const sum = (...ns: number[]) => ns.reduce((a, b) => a + b, 0);
const wrap = (...ns: number[]) => sum(...ns.map((n) => n * 2));
const all = [1, 2, 3];
print(sum(), sum(...all), wrap(...all, 4), math.max(...all), sum(...[...all, ...all]));

//@ sort in loop
const words = ["bb", "a", "ccc"];
for (let i = 0; i < 2; i++) {
	const by = [...words];
	by.sort((x, y) => (i === 0 ? x.size() < y.size() : x.size() > y.size()));
	i === 0 && print(by.size());
}

//@ chained everything
const data = [5, 3, 8, 1, 9, 2];
const top = [...data.filter((x) => x > 2).map((x) => x * 2), 100].filter((x, i, all) => all.indexOf(x) === i).reduce((a, x) => (a.push(x), a), [] as number[]);
print(top.join(","), top.includes(100), top.indexOf(7) === -1, top.size() > data.size());

//@ incrementor callbacks
const list = [1, 2];
let rounds = 0;
for (let i = 0; i < 12; list.forEach((x) => (i += x))) {
	const x = i;
	rounds++;
	if (x === 3) continue;
	rounds += 10;
}
print(rounds);
for (let i = 0, fns = [] as Array<() => number>; fns.size() < 3 || print(fns.map((f) => f()).join(",")) !== undefined; fns.push(() => i), i++) {
	if (i > 5) break;
}

//@ unnamed values near underscore
const _ = "outer";
function f(list: number[]) {
	[list];
	list.forEach((_) => [_]);
	list.forEach((x) => ({ x, _ }));
	const seen = list.map(() => _);
	{
		const _ = 1;
		[_, 2];
		list.forEach((x) => seen.push(`${x + _}`));
	}
	return seen.join(",") + _;
}
print(f([1, 2]), _);

//@ loop in callback in loop
const out: string[] = [];
for (let i = 0; i < 2; i++) {
	["a", "b"].forEach((s) => {
		for (let j = 0; j < 3; j++) {
			if (j === i) continue;
			out.push(`${s}${i}${j}`);
		}
		do {
			i += 0;
			if (s === "a") continue;
			out.push(s);
		} while (i > 5);
	});
}
print(out.join(" "));

//@ callback declares loop name
const out: string[] = [];
for (let i = 0; i < 3; i++) {
	[10, 20].forEach((x) => {
		const i = x + 1;
		out.push(`${i}`);
	});
	[1].forEach((i) => out.push(`p${i}`));
	if (i === 1) continue;
	out.push(`i${i}`);
}
print(out.join(" "));

//@ hoisted inside callback
//= fixed: a function is written before the first statement that may call it
const out: number[] = [];
[1, 2].forEach((x) => {
	out.push(twice());
	function twice() {
		return x * 2;
	}
});
[3].forEach((x) => {
	const get = () => later;
	const later = x + 1;
	out.push(get());
});
print(out.join(","));

//@ numeric keys and names
const o: Record<string, number> = { a: 1 };
const keys = ["a", "b"];
keys.forEach((k) => (o[k] ??= 5));
keys.forEach((k) => o[k]!++);
keys.forEach((k, i) => (o[k + i] = i));
keys.forEach((k) => delete o[k + "0"]);
print(o.a, o.b, o.a0, o.b1);

//@ destructuring assign in callback
let a = 0,
	b = 0;
const pairs2: Array<[number, number]> = [
	[1, 2],
	[3, 4],
];
pairs2.forEach((p) => ([a, b] = p));
print(a, b);
pairs2.forEach(([x, y]) => ([a, b] = [b + x, a + y]));
print(a, b);
const box = { x: 0 };
pairs2.forEach((p) => ({ x: box.x } = { x: p[1] }));
print(box.x);

//@ cond callback inline
const list = [0, 1, 2, 3, 0, 5];
const names = ["", "a", "", "b"];
print(list.filter((x) => x !== 0 && x < 4).join(), names.some((n) => !!n && n !== "a"), names.every((n) => !n || n.size() === 1));
let hits = 0;
list.forEach((x) => { if (x && x % 2 === 1) hits += x; });
list.forEach((x, i) => { if (!x || !names[i]) return; hits += 100; });
print(hits);

//@ cond not chain
function f(a?: number, b?: string, c?: boolean) {
	return [!a, !b, !c, !!a, !(a && b), !(a || c), !(a ?? c), !(b === "x"), !(!a && !b)].map((x) => (x ? 1 : 0)).join("");
}
print(f(), f(0, "", false), f(1, "x", true), f(1, "", false), f(0, "x", true));

//@ coalesce callback
const flags = new Map<string, boolean>([["a", false], ["b", true]]);
const keys = ["a", "b", "c"];
print(keys.map((k) => flags.get(k) ?? true).map((x) => tostring(x)).join(), keys.filter((k) => flags.get(k) ?? true).join());
keys.forEach((k) => flags.get(k) ?? flags.set(k, false));
print(flags.size(), flags.get("c"));

//@ chain callback
interface Item { tags?: string[]; next?: Item; done?: (x: number) => number }
const items: Item[] = [{ tags: ["x", "y"] }, {}, { next: { tags: ["z"], done: (x) => x + 1 } }];
let out = "";
items.forEach((it) => it.tags?.forEach((t) => (out += t)));
items.forEach((it) => it.next?.tags?.forEach((t, i) => { if (i) return; out += t + (it.next?.done?.(i) ?? "?"); }));
print(out, items.map((it) => it.tags?.size() ?? 0).join(), items.map((it) => it.next?.tags?.map((t) => t + t).join() ?? "-").join());

//@ direct map same names
const list = [1, 2, 3];
const x = list.map((x) => x + 1); const v = list.map((v, i) => v * i); const k = list.filter((k) => k > 1);
{ const list2 = list.map((n) => n + list.size()); const list3 = [...list2, ...x]; print(list2.join(), list3.join()); }
print(x.join(), v.join(), k.join());

//@ direct captured
const fs = [1, 2, 3].map((n) => () => n * 10); const again = fs.map((f) => f());
let grown = [1].map((n) => n); const read = () => grown.size(); grown = [1, 2]; print(again.join(), read());

//@ direct in loop
const makers: Array<() => string> = [];
for (let i = 0; i < 3; i++) { const row = [i, i + 1].map((n) => n * 2); if (i === 1) continue; makers.push(() => row.join(":")); }
let j = 0; while (j < 3) { const copy = [...[j], j * j]; j++; if (j === 2) continue; makers.push(() => copy.join("/")); }
print(makers.map((m) => m()).join(" "));

//@ direct hoisted reads
//= fixed: a function is written before the first statement that may call it
const total = sum(); const squares = [1, 2].map((n) => square(n));
function sum() { return [1, 2].reduce((a, b) => a + square(b), 0); }
function square(n: number) { return n * n; }
print(total, squares.join());

//@ direct self reference
const nodes = [1, 2].map((id) => ({ id, all: () => nodes.size() })); print(nodes.map((n) => n.id + n.all()).join());

//@ direct condition value
const flag = [1, 2].includes(2) && ![3].isEmpty(); const empty: string = ""; const name = empty || "x"; const found = [5, 6].find((n) => n > 5) ?? 0; const at = [5, 6].findIndex((n) => n === 6);
print(flag, name, found, at);

//@ direct optional
const maybe = undefined as number[] | undefined; const some = [4, 5] as number[] | undefined;
const m1 = maybe?.map((n) => n + 1); const m2 = some?.map((n) => n + 1); const m3 = some?.filter((n) => n > 4).size() ?? -1;
print(m1, m2?.join(), m3);

//@ direct nested
//= allowed: `push` and `unshift` take spreads anywhere
const grid = [1, 2].map((r) => [10, 20].map((c) => r * c)); const flat = new Array<number>(); grid.forEach((row) => flat.push(...row)); const last = flat[flat.size() - 1];
print(grid.map((r) => r.join("+")).join("|"), flat.join(), last);

//@ direct let reassigned
let rows = [3, 1, 2].sort((a, b) => a < b); const first = rows[0]; rows = rows.map((r) => r + first); print(rows.join(), first);

//@ object parts
//= kept: an object is read as a map
const id = 3; const ids = [1, 2];
const obj = { id, doubled: ids.map((n) => n * id), nested: { copy: [...ids, id], has: ids.includes(id) }, f: (n: number) => n + id, ["k" + id]: ids.size() };
print(obj.id, obj.doubled.join(), obj.nested.copy.join(), obj.nested.has, obj.f(1), (obj as unknown as Map<string, number>).get("k3"));

//@ rest forward and use
function log(prefix: string, ...args: number[]) { let s = prefix; args.forEach((a) => (s += a)); return s + join(...args) + args.size(); }
const join = (...args: number[]) => args.map((a) => a * 2).join("-");
print(log("a", 1, 2), log("b"));

//@ rest in callback
function apply(f: (...n: number[]) => number, ...args: number[]) { return [1, 2].map((m) => f(m, ...args)).join(); }
const add = (...n: number[]) => n.reduce((a, b) => a + b, 0);
print(apply(add, 10, 20), apply(add)); print([[1, 2], [3, 4]].map((pair) => add(...pair)).join());
[1, 2].forEach((...all) => print(...all.filter((_, i) => i < 2)));

//@ add to alias
//= fixed: values that the callback adds are not visited
const a = [1]; const b = a; const seen: number[] = []; for (let i = 0; i < 2; i++) b.forEach((x) => { if (a.size() < 6) a.push(x + 1); seen.push(x); }); print(a.join(), seen.join());

//@ hoist const in callback
const out = [1, 2].map((x) => helper(x)); function helper(x: number) { return LIMIT > x ? x : -x; } const LIMIT2 = 5; var2(); function var2() { print(out.join(), LIMIT2); } declare const LIMIT: number;

//@ map iteration mutation
const m = new Map<string, number>([["a", 1], ["b", 2], ["c", 3]]); for (const [k, v] of m) { if (v === 2) { m.delete(k); continue; } m.set(k, v * 10); } let t = 0; m.forEach((v) => (t += v)); print(t, m.size(), m.has("b"));

//@ string building
let s = ""; for (const w of "a b,c".split(" ")) { s += w.split(",").map((x, i) => (i ? x.upper() : x)).join("") || "-"; s += s.size(); } print(s);

//@ closure counter in while
const fs: Array<() => number> = []; for (let i = 0, j = 10; i < j; i += 3, j--) { fs.push(() => i * 100 + j); if (i > 3) i++; } print(fs.map((f) => f()).join());

//@ all inventory
interface Slot { item?: { name: string; count: number }; locked?: boolean } const slots: Slot[] = [{ item: { name: "sword", count: 1 } }, {}, { item: { name: "potion", count: 0 }, locked: true }, { locked: false }];
const names = slots.map((s) => s.item?.name ?? "-"); const usable = slots.filter((s) => !s.locked && !!s.item?.count); const firstFree = slots.findIndex((s) => !s.item && s.locked !== true); const total = slots.reduce((a, s) => a + (s.item?.count || 10), 0); slots.forEach((s, i) => { s.locked ??= i > 0; if (s.item && !s.item.count) s.item = undefined; }); print(names.join(), usable.size(), firstFree, total, slots.map((s) => (s.locked ? 1 : 0)).join(""), slots[2].item === undefined);

//@ alias
//= fixed: values that the callback adds are not visited
const a = [1]; const b = a; let n = 0; b.forEach((x) => { if (n++ < 9) a.push(x); }); print(a.size());

//@ value in arrow
const f = (b: boolean) => b && print("x"); f(true); f(false); [1, 2].forEach((x) => x > 1 && print(x));

//@ inlined callbacks
const xs = [1, 2, 3]; let c = 0; xs.forEach((x) => x > 1 && print(x)); xs.forEach((x) => x > 1 || print(x)); xs.forEach((x) => (x > 2 ? print("a") : print("b"))); xs.forEach((x) => x > 1 && x < 3 && print("m", x)); xs.forEach((x) => (c += x)); print(c); xs.forEach((x) => void print(x)); xs.forEach((x) => { return x === 2 && print("two"); });

//@ shadow continue (0.6)
//= fixed: a variable named like the loop's stays out of the counter
function lim() { return 4; } const fns: (() => number)[] = []; for (let i = 0; i < lim(); i++) { fns.push(() => i); print("iter", i); if (i === 1) { const i = 99; print("inner", i); continue; } } print(fns.map((f) => f()).join(","));

//@ shadow captured written
//= fixed: a variable named like the loop's stays out of the counter
function lim() { return 9; } const fns: (() => number)[] = []; for (let i = 0; i < lim(); i++) { fns.push(() => i); i++; print("iter", i); if (i === 3) { const i = 99; print("inner", i); continue; } } print(fns.map((f) => f()).join(","));

//@ cond closure
const n = [3][0]; const fns: (() => number)[] = []; function t(f: () => number) { fns.push(f); return true } for (let i = 0; t(() => i) && i < n; i++) { print(i); } print(fns.map((f) => f()).join(","));

//@ inc closure
const n = [3][0]; const fns: (() => number)[] = []; function t(f: () => number) { fns.push(f); return 1 } for (let i = 0; i < n; i += t(() => i)) { if (i === 1) continue; print(i); } print(fns.map((f) => f()).join(","));

//@ destructure captured
const n = [4][0]; const f: (() => number)[] = []; for (let [a, b] = [0, 10]; a < n; [a, b] = [a + 1, b - 1]) { if (a === 1) continue; f.push(() => a + b * 100); } print(f.map((x) => x()).join(","));

//@ modified in cond
const n = [5][0]; const f: (() => number)[] = []; for (let i = 0; i++ < n;) { if (i === 2) continue; f.push(() => i); } print(f.map((x) => x()).join(","));

//@ const fn self in loop closure
const out: (() => number)[] = []; for (let i = 0; i < [3][0]; i++) { const cnt = (n: number): number => n <= 0 ? i : cnt(n - 1); out.push(() => cnt(2)); } print(out.map((f) => f()).join(","));

//@ for of early
//= fixed: a function is written before the first statement that may call it
for (const [k, v] of entries()) print(k, v); function entries() { return pairsOf(["a", "b"]) } function pairsOf(xs: string[]): Array<[string, number]> { return xs.map((x, i) => [x, i] as [string, number]) }

//@ do while closure cond
//= fixed: `continue` in a `do … while` whose condition needs statements
let k = 0; const fs: (() => number)[] = []; do { const m = k; if (fs.size() > 20) throw "too long"; fs.push(() => m); if (m === 1) continue; } while (((k += 1), k < 3)); print(fs.map((f) => f()).join(","));

//@ sort callback
const xs = [3, 1, 2]; xs.sort(cmp); print(xs.join(",")); function cmp(a: number, b: number) { return a < b }

//@ async callback keeps the counter of its round
//= fixed: delays of the same length end in the order in which they began
const out: string[] = []; function lim() { return 3; }
for (let i = 0; i < lim(); i++) { [1, 2].forEach(async (x) => { await Promise.delay(0.1); out.push(`${i}:${x}`); }); if (i === 1) i += 0; }
Promise.delay(1).then(() => print(out.join()));

//@ async callback reads what changes later
let total = 0; const seen: string[] = [];
[3, 1].forEach(async (x, i) => { total += x; await Promise.delay(x / 10); total *= 2; seen.push(`${i}${total}`); }); print(total);
Promise.delay(1).then(() => print(total, seen.join()));

//@ callback that puts values before the others
//= fixed: a callback that adds to the list only sees the values that were there at the start
const a = [1, 2, 3]; const seen2: number[] = []; a.forEach((x) => { seen2.push(x); if (a.size() < 9) a.unshift(x * 10); }); print(a.join(), seen2.join());
const b = [1, 2, 3]; print(b.map((x) => { if (b.size() < 9) b.unshift(0); return x; }).join(), b.join());
const c = [1, 2, 3]; print(c.filter((x) => { if (c.size() < 9) c.insert(1, 7); return x > 1; }).join(), c.join());

//@ a method adds to the list
//= fixed: values that the callback adds are not visited
class Pool { items = [1, 2, 3]; n = 0; add(x: number) { if (this.n++ < 5) this.items.push(x); } tick() { this.items.forEach((x) => this.add(x)); return this.items.size(); } }
print(new Pool().tick());

//@ a function adds to the list
//= fixed: values that the callback adds are not visited
const l = [1, 2]; let n = 0; const add = (x: number) => { if (n++ < 20) l.push(x); }; l.forEach((x) => add(x)); print(l.size()); l.forEach(add); print(l.size());

//@ a method of another file adds to the list
//= fixed: values that the callback adds are not visited
import { Bag } from "./bag";
const bag = new Bag(); bag.items.forEach((x) => bag.add(x)); print(bag.items.join()); print(bag.items.map((x) => bag.add(x)).join(), bag.items.size());
bag.emit(() => bag.on(() => print("late"))); bag.on(() => bag.on(() => print("later"))); bag.emit(); bag.emit();
//@@ bag
export class Bag { items = [1, 2, 3]; private left = 5; private handlers = new Array<() => void>(); add(x: number) { if (this.left-- > 0) this.items.push(x * 10); return x; } on(f: () => void) { this.handlers.push(f); } emit(first?: () => void) { if (first) this.on(first); this.handlers.forEach((f) => f()); } }

//@ lists with a place for each id are visited as before
const a: number[] = []; a[70] = 1; a[5000] = 2; const show = (x: number) => print(x); const f = [show]; let sum = 0; a.forEach((x, i) => { f[0](x); sum += i; }); print(sum);

//@ the next index is written
//= fixed: values that the callback adds are not visited
const l = [1, 2]; let n = 0; l.forEach((x, i) => { if (n++ < 20) l[i + 1] = x; }); print(l.join());

//@ callbacks that add callbacks
//= fixed: values that the callback adds are not visited
const cbs = new Array<() => void>(); let n = 0; const one = () => { if (n++ < 30) cbs.push(one); }; cbs.push(one); cbs.forEach((cb) => cb()); print(n, cbs.size());

//@ functions in the items add items
//= fixed: values that the callback adds are not visited
interface L { run: () => void; m(): void } const ls = new Array<L>(); let n = 0; const mk = (): L => ({ run: () => { if (n++ < 30) ls.push(mk()); }, m() {} }); ls.push(mk()); ls.forEach((l) => l.run()); print(n, ls.size()); ls.forEach(({ run }) => run()); print(n, ls.size()); ls.forEach((l) => l.m());

//@ other names for the list that grows
//= fixed: values that the callback adds are not visited
class Pool { items = [1, 2, 3]; n = 0; add(x: number) { if (this.n++ < 5) this.items.push(x); } tick() { const { items } = this; items.forEach((x) => this.add(x)); const it = this.items; it.forEach((x) => this.add(x)); it.forEach((x) => { if (this.n++ < 30) this.items.push(x); }); return this.items.size(); } }
print(new Pool().tick());

//@ the variable of the growing list changes
//= fixed: values that the callback adds are not visited
let l = [1, 2, 3]; let n = 0; const seen = new Array<number>(); l.forEach((x) => { seen.push(x); if (n++ < 9) { l.push(x); l = [9, 9, 9, 9, 9, 9]; } }); print(seen.join(), l.size());

//@ a method takes from the list and adds to it
class Q { l = [1, 2, 3, 4]; seen = new Array<number>(); step(x: number) { this.seen.push(x); this.l.remove(0); if (x < 3) this.l.push(x); } run() { this.l.forEach((x) => this.step(x)); print(this.seen.join(), this.l.join()); } } new Q().run();

//@ a generic list that a method adds to
//= fixed: values that the callback adds are not visited
class Pool<T extends defined> { items = new Array<T>(); n = 0; add(x: T) { if (this.n++ < 5) this.items.push(x); } } const p = new Pool<number>(); p.items.push(1, 2, 3); p.items.forEach((x) => p.add(x)); print(p.items.size());

//@ every method over a list that grows
//= fixed: values that the callback adds are not visited
class Pool { items = [1, 2, 3]; n = 0; add(x: number) { if (this.n++ < 9) this.items.push(x); return x * 2; } tick() { print(this.items.map((x) => this.add(x)).join()); print(this.items.filter((x, i) => this.add(x) > 2 && i > 0).join()); print(this.items.some((x) => this.add(x) > 100), this.items.every((x) => this.add(x) > 0), this.items.find((x) => this.add(x) === 77), this.items.findIndex((x) => this.add(x) === 77), this.items.mapFiltered((x) => this.add(x)).size()); } }
new Pool().tick();

//@ functions that call each other add to the list
//= fixed: values that the callback adds are not visited
const l = [1, 2]; let n = 0; function a(x: number) { b(x); } function b(x: number) { if (n++ < 9) { l.push(x); a(x); } } l.forEach((x) => { [1].forEach(() => a(x)); }); print(l.size()); l.forEach((x) => l.forEach((y) => { if (n++ < 99) l.push(x + y); })); print(l.size());

//@ reduce: plain
const es = [{ w: 2 }, { w: 3 }]; const total = es.reduce((sum, e) => sum + e.w, 0); print(total, es.reduce((s, e, i) => s + e.w * i, 1), es.reduce((s, e) => s * e.w, 1), es.reduce((s, e) => e.w - s, 1), es.reduce((s, e) => s + `${e.w}`, ""));

//@ reduce: no initial
const l = [4, 2, 9]; const best = l.reduce((a, b) => math.max(a, b)); print(best, l.reduce((a, b) => a - b), l.reduce((a, b, i) => a + b * i)); try { ([] as number[]).reduce((a, b) => a + b); } catch { print("empty"); }

//@ reduce: statements
const l = [4, 2, 9]; const m = l.reduce((acc, x) => { acc.set(x, (acc.get(x) ?? 0) + 1); return acc; }, new Map<number, number>()); print(m.size(), m.get(9)); const n = l.reduce((sum, x) => { sum += x; return sum; }, 0); print(n); const o = l.reduce((sum, x) => { sum += x; return sum * 2; }, 0); print(o); print(l.reduce((sum, x) => (sum += x), 0)); let c = 0; print(l.reduce((sum, x) => { c += x; return sum; }, 7), c);

//@ reduce: kept
const l = [1, 2, 3]; const fs = new Array<() => number>(); const r = l.reduce((sum, x) => { fs.push(() => sum); return sum + x; }, 0); print(r, fs.map((f) => f()).join());

//@ reduce: shadowed
const l = [1, 2]; print(l.reduce((sum, x) => sum + [10, 20].reduce((sum, y) => sum + y * x, 0), 0)); print(l.reduce((a, x) => a + [1].map((a) => a * 100)[0] + x, 0)); print(l.reduce((a, x) => { for (const a of [5]) print("in", a); return a + x; }, 0)); print(l.reduce((a, x) => { { const a = 9; print(a); } return a + x; }, 0));

//@ reduce: outer name
const sum = 100; const l = [1, 2]; print(l.reduce((s, x) => s + x + sum, 0)); const result = 3; print(l.reduce((acc, x) => acc + x * result, 0), l.reduce((result, x) => result + x, 1));

//@ reduce: reassigned list
let l = [1, 2, 3]; const r = l.reduce((s, x) => { l = [9]; return s + x; }, 0); print(r, l.join()); class A { l = [1, 2, 3]; run() { return this.l.reduce((s, x) => { this.l = [7, 7, 7, 7]; return s + x; }, 0); } } print(new A().run());

//@ reduce: grows
const l = [1, 2, 3]; print(l.reduce((s, x) => { if (l.size() < 9) l.push(x); return s + x; }, 0), l.size());

//@ reduce: patterns
const l = [{ a: 1, b: [2] }, { a: 3, b: [4] }]; print(l.reduce((s, { a, b: [c] }) => s + a * c, 0)); print(l.reduce(([x, y], { a }) => [x + a, y + 1], [0, 0]).join()); print(l.reduce((s = 1, e) => s + e.a, undefined as number | undefined));

//@ reduce: no return
const l = [1, 2]; print(l.reduce((s: number | undefined, x) => { print(s, x); return undefined; }, 5)); print(l.reduce((s, x) => { if (x > 1) return s; return s + x; }, 5)); 

//@ reduce: reserved
//= allowed: names that Luau reserves or can't have are renamed
const l = [1, 2]; print(l.reduce((end, type) => end + type, 0)); const f = () => l.reduce((nil, x) => { nil += x; return nil; }, 0); print(f());

//@ reduce: nested use
const g = [[1, 2], [3]]; print(g.reduce((all, part) => all + part.reduce((s, x) => s + x * all, 0), 1)); print(g.map((p) => p.reduce((a, b) => a + b, 0)).reduce((a, b) => a * b, 1)); print(g.reduce((a, p) => [...a, ...p], new Array<number>()).join());

//@ reduce: statement
const l = [1, 2]; l.reduce((s, x) => { print(s, x); return s + x; }, 0); l.reduce((s, x) => s + x); const o = { t: l.reduce((s, x) => s + x, 0), u: 1 }; print(o.t); let q = 5; q = l.reduce((s, x) => s + x + q, 0); print(q); q += l.reduce((s, x) => s + q, 0); print(q);

//@ reduce: closure result
const l = [1, 2, 3]; const t = l.reduce((fn, x) => () => fn() + x, () => 0); print(t()); const comp = [(x: number) => x + 1, (x: number) => x * 2].reduce((f, g) => (x) => g(f(x))); print(comp(3));

//@ reduce: async
const l = [1, 2, 3]; const p = l.reduce(async (prev, x) => { const s = await prev; print(s, x); return s + x; }, Promise.resolve(0)); p.then((v) => print("done", v));

//@ reduce: levels
const l = [1]; try { l.reduce((s, x) => { error("lvl", 2); return s + x; }, 0); } catch (e) { print(typeIs(e, "string")); }

//@ reduce: unused names
print([5, 6, 7].filter((_, i) => i < 2).join(), [5, 6].find((_x, i) => i === 1), [5, 6].map((_, i) => i).join(), [1, 2].findIndex((_, i) => i === 1), [3, 4].filter((_) => true).join(), [3, 4].filter((_v) => _v > 3).join()); const _ = 4; print([1, 5].filter((x) => x > _).join(), [1, 5].filter((_, i) => i > 0).join(), _);

//@ from map: map
//= kept: a ReadonlyMap constructor exists in Roblox only
interface P { id: string; n: number } const ps: P[] = [{ id: "a", n: 1 }, { id: "b", n: 2 }]; const byId = new Map(ps.map((p) => [p.id, p] as const)); print(byId.size(), byId.get("b")!.n); const m2 = new Map(ps.map((p, i) => [p.id, i])); print(m2.get("b")); const s = new Set(ps.map((p) => p.n)); print(s.has(2), s.size()); print(new Set(ps.map((p) => p.id)).has("z"), new ReadonlyMap(ps.map((p) => [p.n, p.id])).get(1));

//@ from map: other shapes
const l = [1, 2]; const pair = (x: number): [number, string] => [x, `v${x}`]; const a = new Map(l.map(pair)); print(a.get(2)); const b = new Map(l.map((x) => pair(x))); print(b.get(1)); const c = new Map(l.filter((x) => x > 1).map((x) => [x, x * 2])); print(c.get(2), c.size()); const d = new Set(l.map((x) => { const y = x * 3; return y; })); print(d.has(6)); const e = new Map([...l.map((x) => [x, 1] as [number, number]), [9, 9]]); print(e.get(9)); const long = new Map(l.map((x) => { print(x, x + 1, x + 2, x + 3, x + 4, x + 5, x + 6, x + 7, x + 8, x + 9, x + 10, x + 11, x + 12, x + 13, x + 14, x + 15); return [x, 1] as [number, number]; })); print(long.size());

//@ from map: uses
const l = [1, 2]; let m = new Map([[5, 5]]); m = new Map(l.map((x) => [x, (m.get(5) ?? 0) + x])); print(m.get(1), m.size()); let s = new Set([1]); s = new Set(l.map((x) => (s.has(x) ? 10 : 20))); print(s.has(10), s.has(20)); const f = (k: Map<number, number>) => k.size(); print(f(new Map(l.map((x) => [x, x]))), [...new Set(l.map((x) => x % 1))].size()); const w = new WeakMap(l.map((x) => [{ x }, x])); print(typeIs(w, "table"));

//@ from map: inner
//= fixed: values that the callback adds are not visited
const l = [1, 2]; const g = new Map(l.map((x) => [x, new Map(l.map((y) => [y, x * y]))])); print(g.get(2)!.get(2)); const h = new Map(l.map((x) => [x, l.map((y) => y + x)])); print(h.get(2)!.join()); const q = new Set(l.map((x) => new Set(l.map((y) => y + x)).size())); print(q.has(2)); const grow = [1, 2]; print(new Map(grow.map((x) => { if (grow.size() < 9) grow.push(x); return [x, 1] as const; })).size(), grow.size()); const cbs = [() => 1, () => 2]; print(new Set(cbs.map((c) => c())).has(2));

//@ from map: keys twice
//= kept: a map holds no `undefined`
const l = [1, 2, 1]; const m = new Map(l.map((x, i) => [x, i])); print(m.get(1), m.size()); const o = [{ k: "a", v: 1 }, { k: "a", v: 2 }]; print(new Map(o.map(({ k, v }) => [k, v])).get("a")); const optional = [{ k: "a" as string, v: undefined as number | undefined }]; print(new Map(optional.map(({ k, v }) => [k, v])).size());

//@ void arrows
const log = new Array<string>(); const buy = (x: number) => { log.push(`b${x}`); return x; }; const h: { a: (n: number) => void; b?: () => void } = { a: (n) => void buy(n), b: () => void buy(9) }; h.a(1); h.b?.(); const each = (f: () => void) => f(); each(() => void buy(3)); const g: () => undefined = () => void buy(4); print(g()); const u: () => unknown = () => void buy(5); print(u()); const lst = new Array<defined>(); lst.push((u() ?? 1) as defined); print(lst.size()); [1, 2].forEach((x) => void buy(x)); print(log.join()); const t = task.spawn(() => void buy(7));  const v = () => void buy(8); print(tostring(v()));

//@ calls of every kind in a callback
import { add, Kind, tools } from "./lib";
namespace N { export function twice(x: number) { return x * 2; } export const thrice = (x: number) => x * 3; }
const short = (x: number) => x + 1; const o = { short, method(x: number) { return x; }, inner: { deep: (x: number) => x } };
interface Later { run?: (x: number) => number; go(x: number): number } const later: Later = { go(x) { return x; } };
function each<T extends defined>(list: T[], f: (value: T) => number) { return list.map((value) => f(value)).join(); }
class Base { protected list = [1]; make?(x: number): number; constructor(private f: (x: number) => number) {} run() { return this.list.map((x) => this.f(x) + (this.make?.(x) ?? 0)).join(); } }
print([1, 2].map((x) => add(x) + N.twice(x) + N.thrice(x) + o.short(x) + o.method(x) + o.inner.deep(x) + (later.run?.(x) ?? 0) + later.go(x) + tools.sub(x) + Kind.A).join());
print(each([1, 2], (x) => x), new Base((x) => x + 5).run(), [3].map((x) => ((y: number) => y)(x))[0], [[1, 2]].map(([a, b]) => add(a) + b)[0]);
//@@ lib
export const add = (x: number) => x + 1; export enum Kind { A = 10 } export const tools = { sub: (x: number) => x - 1 };

//@ reduce: parameters named as the list
const list = [1, 2, 3]; const fs = new Array<() => number>(); print(list.reduce((list, x) => { fs.push(() => list); return list + x; }, 0), fs.map((f) => f()).join());
print(list.reduce((list, x) => list + x, 0), list.reduce((sum, list) => sum + list, 0), list.reduce((sum, x, list) => sum + x * list, 0), list.reduce((x, list, fs) => { const get = () => x; return get() + list * fs; }, 1));
const r = list.reduce((sum, r) => { fs.push(() => sum + r); return sum + r; }, 0); print(r, fs.map((f) => f()).join()); list.forEach((list) => fs.push(() => list)); fs.forEach((fs) => print(fs()));

//@ callbacks that return early, with names that come twice
const xs = [1, 2, 3];
function a() { const kept = xs.filter((x) => { if (x > 1) { const kept = 2; return x > kept; } return true; }); return kept.join(); } print(a());
function b() { const x = xs.find((x) => { if (x > 2) return true; return false; }); return x; } print(b());
function c() { const x = xs.map((x) => { if (x > 2) return 0; return x; }); return x.join(); } print(c());
function d() { const i = xs.findIndex((x, i) => { if (i > 1) return true; return false; }); return i; } print(d());
function e() { const sum = xs.reduce((sum, x) => { if (x > 2) return sum; { const sum = 5; if (x === 2) return sum; } return sum + x; }, 0); return sum; } print(e());
function f(xs: number[]) { const r = xs.filter((xs) => { if (xs > 2) return true; return xs === 1; }); return r.join(); } print(f([1, 2, 3]));
print(xs.filter((x) => { if (x > 1) { const x = 0; return x === 0; } return false; }).join());

//@ callbacks that return early in loops, switches and try
const xs = [1, 2, 3, 4];
print(xs.map((x) => { for (const y of xs) if (y > x) return y; return 0; }).join()); print(xs.map((x) => { switch (x) { case 1: return 5; case 2: return 6; } return x; }).join());
print(xs.map((x) => { try { if (x > 2) return x; if (x === 1) throw "e"; } catch { return 9; } return 2; }).join()); xs.forEach((x) => { do { if (x > 1) return; print(x); } while (false); });
xs.forEach((x) => { xs.forEach((y) => { if (y > x) return; print(x, y); }); if (x > 2) return; print("end", x); });

//@ callbacks that return early and closures
const xs = [1, 2, 3]; const fs = xs.map((x) => { if (x > 2) return () => x; const y = x * 2; return () => y; }); print(fs.map((f) => f()).join());
print(new Map(xs.map((x) => { if (x > 2) return ["big", x] as const; return ["small", x] as const; })).get("small"), new Set(xs.map((x) => { if (x > 2) return 1; return x; })).size());

//@ filters that are only counted
const xs = [1, 2, 3]; let n = 0; const f = (x: number) => { n++; return x > 1; }; const m = new Map([[1, xs]]);
print(xs.filter(f).size(), xs.filter(f).isEmpty(), n, m.get(1)?.filter(f).size(), m.get(2)?.filter(f).size(), !xs.filter((x) => x > 5).isEmpty());
print(xs.map((x) => xs.filter((y) => { if (y > x) return true; n++; return false; }).size()).join(), n); while (xs.filter((x) => x > 0).size() > 1) xs.pop(); print(xs.size());

//@ rest arguments in callbacks
const on: Array<(...a: number[]) => void> = [(...a) => print(a.size(), a[0], a[1]), (x, y) => print(x, y)];
const emit = (...args: number[]) => on.forEach((f) => f(...args)); emit(1, 2); emit(3); const later = (...args: number[]) => on.map((f) => () => f(...args)); later(4, 5).forEach((f) => f());
const max = (first: number, ...args: number[]) => [1, 9].map((x) => { if (x > first) return x; return math.max(first, x, ...args); }).join(); print(max(2, 5, 6));
const hidden = (...args: number[]) => { [7].forEach((x) => { const args = [x]; on.forEach((f) => f(...args)); }); [1].forEach(() => print(...args)); }; hidden(1, 2); const safe = (...args: number[]) => on.forEach((f) => { try { f(...args); } catch { print("no"); } }); safe(6, 7);
