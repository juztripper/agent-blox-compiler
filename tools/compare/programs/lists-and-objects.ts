//@ 1
let i = 0; const a = [10,20,30]; a[i++] += a[i++]; print(a[0],a[1],a[2],i);

//@ 2
let i = 0; const a = [1,2,3]; const f=()=>{i++; return i}; a[f()] = f() + a[i]; print(a[0],a[1],a[2],i);

//@ 3
let o: {x:number} = {x:1}; const p = o; o.x += (o = {x:50}, 3); print(o.x, p.x);

//@ 4
let x=1; const a=[x,x++,x,[x++,x]] as (number|number[])[]; print(a[0],a[1],a[2],(a[3] as number[])[0],(a[3] as number[])[1]);

//@ 5
let k=0; const o:Record<string,number>={[`a${k++}`]:k,[`a${k++}`]:k++,b:k}; print(o.a0,o.a1,o.b);

//@ 6
const [a,,b=7,...c]=[1,2,undefined,4,5] as (number|undefined)[]; print(a,b,c.size(),c[0],c[1]);

//@ 7
let a=1,b=2,c=3; [a,b,c]=[c,a,b]; print(a,b,c);

//@ 8
const arr=[1,2,3]; [arr[0],arr[1],arr[2]]=[arr[2],arr[0],arr[1]]; print(arr[0],arr[1],arr[2]);

//@ 9
let i=0; const arr=[0,0,0]; [arr[i++],arr[i++],i]=[5,6,7]; print(arr[0],arr[1],arr[2],i);

//@ 10
let a=0,b=0; const o={a:1,b:2}; print(({a,b}=o).a,a,b); ({a:b,b:a}=o); print(a,b);

//@ 11
function f({a,b=a}:{a:number,b?:number},[x,y=x]:number[]=[9],...[p,q]:number[]){print(a,b,x,y,p,q)} f({a:1}); f({a:1,b:2},[3,4],5,6);

//@ 12
let k="x"; const {[k]:v,...rest}={x:1,y:2} as Record<string,number>; print(v,rest.x,rest.y);

//@ 13
const [x,[y,...z]]=[1,[2,3,4]] as [number,number[]]; print(x,y,z.size());

//@ 14
const [a,b]="hé"; print(a,b);

//@ 15
const [a,...b]="hello"; print(a,b.join("-"));

//@ 16
const m=new Map([["a",1],["b",2]]); const [[k,v]]=m; print(k,v);

//@ 17
const s=new Set([1]); const [x=9,y=8]=s; print(x,y);

//@ 18
let x:number|undefined; ({x=3}={} as {x?:number}); print(x); [x=4]=[]; print(x);

//@ 19
const o={a:{b:1}}; let t={c:0}; ({a:{b:t.c}}=o); print(t.c);

//@ 20
let a=[1,2]; let i=0; [i,a[i]]=[1,5]; print(i,a[0],a[1]);

//@ 21
const o={get:1,x:[1,{y:"z"}]} as {x:[number,{y:string}]}; const {x:[n,{y}]}=o; print(n,y);

//@ 22
const [a,b,...rest]=new Set([1,2,3,4]); print(a,b,rest.size());

//@ 23
//= kept: a list has no `length` or `size` field
const {size}=[1] as unknown as {size:number|undefined}; print(typeIs(size,"nil"));

//@ 24
let x=1,y=2; const f=()=>{ x=5; return [10,20] }; [x,y]=f(); print(x,y); [x,y]=[y,x+1]; print(x,y);

//@ 25
let o:{a:number,b?:{c:number}}={a:1}; const {b:{c}={c:o.a}}=o; print(c);

//@ 26
const f=(...a:number[])=>a.size(); print(f(...[1,2],), f(1,...[2,3]));

//@ 27
const a=[1,2]; const b=[...a,a.push(3),...a]; print(b.size(),b[2]);

//@ 28
const o={a:1,b:2}; const p={...o,b:3,...{a:9},c:o.a}; print(p.a,p.b,p.c); const q={b:5,...(undefined as {b:number}|undefined)}; print(q.b);

//@ 29
print([..."abc"].join("-"), math.max(...[1,5,3])); print([...[1,2],...[3]].size());

//@ 30
//= refused noPrecedingSpreadElement
let a=[1]; const f=(...x:unknown[])=>x.size(); print(f(...a,...(a=[1,2,3])) );

//@ 31
const f=(a:number,...r:number[])=>print(a,...r); f(1); f(1,2,3); f(...([4,5] as [number,number]));

//@ 32
const o={a:1} as {a?:number}; delete o.a; print(o.a, delete (o as {a?:number}).a);

//@ 33
const m=new Map<string,number>(); m.set("a",1).set("b",2); print(m.size(),m.has("a"),m.delete("a"),m.delete("a"),m.get("a"),m.size()); m.clear(); print(m.isEmpty());

//@ 34
let n=0; const m=new Map([[n++,n++],[n++,n++]]); print(m.get(0),m.get(2));

//@ 35
//= kept: a map can't hold `undefined`
const m=new Map<string,number|undefined>([["a",undefined]]); print(m.has("a"),m.size());

//@ 36
//= kept: `new Array(size, value)` is roblox-ts's
const a=new Array<number>(3,0); print(a.size()); print(new Array(2,"x").join(","));

//@ 37
const a=[1,2,3]; print(a.pop(),a.shift(),a.size(),a.unshift(7),a[0],a.push(1,2,3),a.join("|"));

//@ 38
const a:number[]=[]; print(a.pop(),a.shift(),a[0],a.join(",")==="", a.push()); print(a.size());

//@ 39
const a=[1,2,3,4,5]; print(a.move(1,3,0).join(","));

//@ 40
const a=[1,2]; let i=0; a[i]=a[i=1]; print(a[0],a[1],i); a[i++]++; print(a[1],i); a[0]=i++;

//@ 41
const a=[[1,2],[3,4]]; a[1][0]+=a[0][1]; print(a[1][0]); const i=0.5; print(a[i*2][1]); print(a[a[0][0]][a[0][0]]);

//@ 42
const t:[number,string]=[1,"a"]; const [n,s]=t; print(n,s,t[1]); const u=[...t,3] as const; print(u[2]);

//@ 43
const a=[5,6]; print(a.push(7), a.push(8)); const l=a.push(9); print(l); print(a.unorderedRemove(0),a[0]); print(a.insert(1,99) as unknown===undefined,a[1]);

//@ 44
const o={"a b":1,"end":2,and:3,$x:4,_y:5,"1":6,1.5:7}; print(o["a b"],o.end,o.and,o.$x,o["1"],o[1.5]);

//@ 45
function f(){ return } print(f()); const x=[f(),f()] as unknown as defined[]; print((x as unknown as number[])[0]);

//@ 46
function f(a?:number,b?:number){ print(a,b) } f(undefined,2); f(...([undefined,3] as [number|undefined,number]));

//@ 47
let n=0; const o=()=>{n++; return arr}; const arr=[1]; o()[0]++; o()[0]+=o()[0]; print(arr[0],n); const s=o()[0]++ + ++o()[0]; print(s,arr[0],n);

//@ 48
const o={x:1}; const f=()=>{o.x++; return o.x}; print(o.x+f()+o.x); print(o.x,f(),o.x); const arr=[o.x,f(),o.x]; print(arr.join(","));

//@ 49
const o={x:1}; const r={a:o.x,b:o.x++,c:o.x,d:++o.x}; print(r.a,r.b,r.c,r.d); print(`${o.x}${o.x++}${o.x}`); print(o.x*(o.x=2)*o.x);

//@ 50
let a=[1,2,3]; const r=a[0]+(a=[9,9,9],a[0])+a[1]; print(r); let s="a"; print(s+(s="b")+s); print(s===(s="c"), s);

//@ 51
const t=["a","b"] as [string,string]; const [k,...r]=t; print(k,r[0]); const g=(...[x,y]:[number,number])=>x-y; print(g(5,3));

//@ 52
const a=<T extends readonly number[]>(x:T)=>x[0]; print(a([7,8])); const b=<T extends {[k:number]:number}>(x:T)=>x[0]; print(b({0:5})); const c=(x:number[]&{q?:1})=>x[1]; print(c([1,2]));

//@ 53
//= refused only here, noMixedArrayIndex: a list or another object: the two start at different keys
type Q=number[]|undefined; const f=(x:Q)=>x![0]; print(f([3])); const g=(x:number[]|{[n:number]:number})=>x[1]; print(g({1:"r" as never as number}));

//@ 54
//= refused only here, noMixedArrayIndex: a list or another object: the two start at different keys
const g=(x:number[]|{[n:number]:number})=>x[1]; print(g([10,20]));

//@ 55
const a=[1,2,3]; const {0:x,2:y}=a; print(x,y); const {0:p,...r}={0:"z",1:"w"}; print(p,r[1]);

//@ 56
//= refused noMacroObjectSpread
const t=[1,"a",true] as const; print(t[0],t[1],t[2]); const {[1]:q}=t; print(q); const o={...[1,2]} as unknown as number[]; print(o.size());

//@ 57
//= fixed: the first item of an ArrayLike and of `in` is number 0
const a=[1,2,3]; delete (a as (number|undefined)[])[1]; print(a[1]); print(0 in a, 3 in a, 1 in {1:2});

//@ 58
const k="x" as "x"|"y"; const o={x:1}; print(k in o, "y" in o);

//@ 59
const a=[1,2]; const b=[...a]; b.push(3); print(a.size()); const c={...{a}}; c.a.push(4); print(a.size());

//@ 60
let x=0; const o={get:()=>{x++;return{v:1}}}; const y=o.get().v=5; print(x,y); let a,b:number; a=b=3; print(a,b); const arr=[0,0]; let i=0; arr[i++]=arr[i++]=i; print(arr[0],arr[1],i);

//@ 61
const o:Record<string,number>={}; let k="a"; o[k]=(k="b",1); print(o.a,o.b); o[k+="c"]=k.size(); print(o.bc);

//@ 62
const a=[1,2,3]; let i=0; a[i]=i=2; print(a[0],i); const f=()=>{a.push(9);return 1}; a[a.size()-1]=f(); print(a.join(","));

//@ 63
let o={v:1}; const old=o; o.v=(o={v:9}).v+1; print(old.v,o.v); let g=[1]; const og=g; g[0]=(g=[5],7); print(og[0],g[0]);

//@ 64
const a=[1,2,3]; const o={a}; const [x,...y]=[...a,...a]; print(x,y.size()); const f=(...z:number[])=>{z.push(9);return z}; f(...a); print(a.size());

//@ 65
const a=[1,2]; let i=0; const b=[i++,...a,i++,...a,i]; print(b.join(","));

//@ 66
let a=[1,2]; const b=[...a,...(a=[3],a),a.size()]; print(b.join(","));

//@ 67
const s=new Set([1]); const b=[0,...s,5,...s,...[7],8]; print(b.join(",")); const m=[...new Map([["a",1]])]; print(m[0][0],m[0][1]);

//@ 68
const [a,b]=[():number=>b(),()=>2]; print(a()); const {x}={x:()=>typeIs(x,"function")}; print(x());

//@ 69
const x=10; function q({a=x}:{a?:number}={}){ const x=99; return a+x } print(q());

//@ 70
function f(){ let x=1; const inc=()=>++x; return [inc,()=>x] as const } const [i,g]=f(); i(); i(); print(g());

//@ 71
//= kept: a list can't hold `undefined`
const f=():void=>{}; const a:unknown[]=[f()]; print(a.size()); const x=f(); print(x); const o={x:f()}; const s=new Set<number>(); print(f()===undefined); const h=(x?:unknown)=>x; print(h(f())); print(tostring(f()));

//@ 72
//= refused noForInStatement
for(const k in {a:1}) print(k);

//@ 73
//= refused noGetterSetter
const o={ get x(){return 1} }; print(o.x);

//@ 74
const o={ "constructor":1, new:2, __index:3 }; print(o.constructor,o.new,o.__index);

//@ 75
const a=[1,2,3] as const; const [x,...y]=a; print(x,y[1]); type L=typeof a[number]; let v:L=2; v=3; print(v);

//@ 76
const a=[1,2]; print((a)[0],(a as number[])[1],(a!)[0],((a))[((0))]); (a as number[])[0]=5; (a[1] as number)+=3; (a)[1]++; print(a[0],a[1]); let q=1; (q as number)=4; (q)++; print(q);

//@ 77
let a=[3,2,1]; [a[0],a[2]]=[a[2],a[0]]; print(a.join("")); let i=0; [a[i++],a[i++]]=[a[i],a[i+1]]; print(a.join(","),i); const swap=(x:number,y:number)=>{ [x,y]=[y,x]; return x-y }; print(swap(1,5));

//@ 78
let a=0; const r=([a]=[5]); print(r[0],a); const f=()=>([a]=[6]); print(f()[0]); let b:number; const q=({b}={b:3}); print(q.b,b); const g=(x=([a]=[9]))=>x[0]; print(g(),a);

//@ 79
const a=[1,2,3]; const [,,c]=a; print(c); let z:number; [,z]=a; print(z); const {[0]:p}=a; print(p); const n:[number,[string,{q:boolean}]]=[1,["s",{q:true}]]; const [g,[h,{q}]]=n; print(g,h,q); const {}=a; const []=a; print("e");

//@ 80
const f=([a,b]:[number,number]=[1,2],{c}:{c:number}={c:3},...[d,...e]:number[])=>print(a,b,c,d,e.size()); f(); f([5,6],{c:7},8,9,10);

//@ 81
const o={a:{b:[{c:1}]}}; o.a.b[0].c+=o.a.b[0].c++; print(o.a.b[0].c); o.a.b[0].c=o.a.b[0].c++ +1; print(o.a.b[0].c); let j=0; const l=[[1],[2]]; l[j++][0]=l[j][0]+j; print(l[0][0]); l[--j][0]*=l[j+1][0]; print(l[0][0],j);

//@ 82
let x=1; const f=(...a:number[])=>a.join(","); print(f(x,x++,x+(x=10),x,-x,x--)); const o={v:1,inc(){ return ++this.v }}; print(f(o.v,o.inc(),o.v)); print(`${x}-${++x}-${x}`); print([x,++x,x].join()); print(x===x++, x<x++, x+x++);

//@ 83
//= kept: `idiv` is roblox-ts's
print((-7).idiv(2), (7).idiv(-2), (2+5).idiv(2)*2, 2**(4).idiv(2), -(7).idiv(2), [1,2,3].size().idiv(2), (7).idiv((3).idiv(2)), 10-(7).idiv(2)-1);

//@ 84
const [a,b]=[undefined,2] as [number|undefined,number]; print(a,b); const [c,...d]=[undefined,1,2] as [number|undefined,number,number]; print(c,d.size(),d[0]); const e=[1,undefined,3] as [number,number|undefined,number]; const [,...g]=e; print(g[1]); const h=[...e]; print(h[2]);

//@ 85
const f=(a?:number,...r:(number|undefined)[])=>{ print(a,r[0],r[1]) }; f(1,undefined,3); f(undefined,2); const g=(...r:(number|undefined)[])=>f(...(r as [number])); g(undefined,undefined,3); g(1,undefined,3);

//@ 86
const a=[1,2,3]; const b=a; b[5]=9; print(a[5],a[3]); const s={}; const m=new Map<object,number>([[s,1]]); print(m.get(s),m.get({}));

//@ 87
const a=[1,2,3]; print(a[-1],a[3],a[1.5]); const f=(i:number)=>a[i]; print(f(-1)); a[-1]=5; print(a.size(),a[-1]); let k=-1; print(a[k+1],a[++k]); print(a[a.size()]);

//@ 88
function f<K extends number>(a:number[],k:K){return a[k]} print(f([1,2],1)); function g<T extends unknown[]|string[]>(a:T){return a[0]} print(g([1])); function h<A extends number[],B extends A>(b:B){ return b[1] } print(h([1,2])); type W<T>=T extends unknown?T[]:never; const w:W<number|string>=[1,2]; print(w[1]);

//@ 89
//= own: the first item of an ArrayLike and of `in` is number 0
//> nil
//> 4 2
//> a
const o=[1,2] as unknown as {0:number,1:number}; print(o[0]); const n:ArrayLike<number>=[4,5]; print(n[0],n.size()); const u:unknown[]|readonly string[]=["a"]; print(u[0]);

//@ 90
const a=[1,2]; const k="0" as unknown as number; print(a[k]);

//@ 91
//= refused noForInStatement
const a=[10,20,30]; for(const i in a) print(i);

//@ 92
//= kept: `insert` and `remove` out of range are Luau's
const a:number[]=[]; a[0]=1; a[1]=2; a[a.size()]=3; print(a.join("")); a.push(a.shift()!); print(a.join("")); a.insert(0,9); print(a.join("")); a.insert(a.size(),8); print(a.join("")); print(a.remove(99),a.size()); print(a.remove(-1),a.size());

//@ 93
const o={v:1,f(){return this}} ; const {f}={f:()=>1}; print(f()); print(o["f"]().v,(o)["f"]().v,o.f().f().f().v); const arr=[(x:number)=>x*2]; print(arr[0](4)); const mm={k:[{g(this:void,x:number){return x}}]}; print(mm.k[0].g(3));

//@ 94
const o={a:[1,2,3]}; const {a:[,...r],a:{0:z}}=o; print(r.join(),z); let {a}=o; a=[9]; print(o.a.size()); const {a:q=[7]}={} as {a?:number[]}; print(q[0]); const fn=({a}:{a:number[]})=>{a=[1]; return a}; print(fn(o).size());

//@ 95
let n=0; const f=()=>++n; const a=[f(),...[f(),f()],f()]; print(a.join()); const o={a:f(),...{b:f()},c:f()}; print(o.a,o.b,o.c); print(math.max(f(),f())-f()); const [p=f(),q=f()]=[undefined,5]; print(p,q,n); const {u=f(),v=u}={} as {u?:number,v?:number}; print(u,v);

//@ 96
const l:string[]=[]; const k=(s:string)=>{l.push(s);return s}; const o:Record<string,Record<string,number>>={a:{b:1}}; o[k("a")][k("b")]=k("c").size(); o[k("a")][k("b")]+=k("d").size(); o[k("a")][k("b")]++; delete o[k("a")][k("b")]; print(l.join(""),o.a.b);

//@ 97
function f(a:number,b:number,c:number){return `${a},${b},${c}`} let i=1; print(f(i,i++,i),f(i++,i,i++),f(++i,i,-i)); const h={i:1}; print(f(h.i,h.i++,h.i),f(h.i++,h.i,h.i++)); const ar=[1]; print(f(ar[0],ar[0]++,ar[0])); print(f(ar[0],(ar[0]=9),ar[0]));

//@ 98
//= fixed: the first item of an ArrayLike and of `in` is number 0
const f=(a:ArrayLike<number>)=>a[0]; print(f([4,5]));

//@ 99
//= fixed: the first item of an ArrayLike and of `in` is number 0
print(0 in [5]); const a=[1,2,3]; let i=2; print(i in a, 3 in a);

//@ 100
const a=[,1] as (number|undefined)[]; print(a[1]);

//@ 101
const o={["a"]:1,"b-c":2,3:4,[`d`]:5}; print(o.a,o["b-c"],o[3],o.d); const k="z" as const; const p={[k]:1}; print(p.z,p[k]);

//@ 102
const f=<T extends object,>(o:T)=>({...o,q:1}); print(f({z:2}).z, f({z:2}).q); type R=ReturnType<typeof f>; const g=function<T>(this:void,x:T){return x}; print(g(1));

//@ 103
let [a,b=a]=[1] as number[]; print(a,b); let {c,d=c}={c:1} as {c:number,d?:number}; print(c,d); [a,b]=[b+1,a+1]; print(a,b); [a=5]=[] as number[]; print(a);

//@ 104
const f=(...args:Parameters<typeof g>)=>g(...args); const g=(a:number,b=2)=>a+b; print(f(1),f(1,5)); const h=(a:number,...[b,c=3]:[number,number?])=>a+b+c; print(h(1,2),h(1,2,9));

//@ 105
let s="x"; s+=1+2; s+="a"+1; print(s); let n=2; n**=3; n%=5; n<<=2; n|=1; n^=3; n&=14; print(n); n-=-1; print(n); const w=[1]; w[0]**=2; w[w.size()-1]+=1; print(w[0]);

//@ 106
const c = {a:1} as const; const {a, ...others} = {...c, b: 2, c: 3}; print(a, others.b, others.c); const [f1, ...[f2, f3]] = [1,2,3]; print(f1,f2,f3); const {x:{...r}}={x:{y:1}}; print(r.y);

//@ frozen clone then write
//= kept: the program asks for something that only Luau has
const l = table.freeze([1, 2]) as number[]; const c = [...l]; c[0] = 9; print(c[0], l[0]);

//@ nested array clone shallow
const l = [[1], [2]]; const c = [...l]; c[0].push(5); c[1] = [7]; print(l[0].size(), l[1][0], c === l);

//@ push result of clone capacity
const l = [1, 2, 3]; const c = [...l, ...l, 7, ...[8, 9]]; c.push(1); c.unshift(0); print(c.join("|"), c.size(), l.size());

//@ clone sparse by pop
const l = [1, 2, 3, 4]; l.pop(); l.pop(); const c = [...l, 5]; print(c.join("|"), c.size());

//@ clone hole at end
const l: defined[] = [1, 2, 3, 4]; (l as unknown as { [k: number]: undefined })[2] = undefined; const c = [...l]; print(c.size(), l.size()); c.push(9); print(c[c.size() - 1]);

//@ clone sorted list hash part
//= kept: a list that isn't filled from 1 has no size
const l: number[] = []; (l as { [k: number]: number })[2] = 3; (l as { [k: number]: number })[1] = 2; (l as { [k: number]: number })[0] = 1; const c = [...l]; print(c.size(), c.join("|"));

//@ spread clone order args
const f = (a: number[], b: number) => print(a.size(), b); const l = [1, 2]; f([...l], l.push(3)); f([...l], l.pop()!);

//@ spread clone order array
const l = [1, 2]; const r = [[...l].size(), l.push(3), [...l].size()]; print(r[0], r[1], r[2]); const q = [[...l], [l.push(4)], [...l]]; print(q[0].size(), q[2].size());

//@ spread clone order object
const l = [1, 2]; const r = { a: [...l], b: l.push(3), c: [...l] }; print(r.a.size(), r.b, r.c.size());

//@ spread order later element pushes
const l = [1, 2]; const r = [...l, l.push(9), ...l]; print(r.join());

//@ spread reassigned
let l = [1, 2]; const r = [...l, (l = [5]).size(), ...l]; print(r.join());

//@ spread fn call
let n = 0; const g = () => { n++; return [n, n]; }; const r = [...g(), n, ...g(), n]; print(r.join());

//@ spread rest param
function f(...xs: number[]) { const a = [...xs]; a.push(1); const b = [...xs, 7]; return [xs.size(), a.size(), b.size()].join(); } print(f(1, 2));

//@ spread rest param with nil
function f(...xs: (number | undefined)[]) { return [...xs].size(); } print(f(1, undefined, 3));

//@ spread tuple empty
const l = new Array<number>(); print([...l].size(), [...l, 1].join(), [...l, ...l].size(), [...l, ...[1]].join());

//@ spread literal
print([...[1, 2], 3].join(), [...[1, 2]].join(), [...[...[1], 2], 3].join());

//@ spread literal alias
const mk = () => { const a = [...[1, 2]]; a.push(3); return a; }; print(mk().size(), mk().size());

//@ spread set/map/string first
print([...new Set([1])].join(), [..."ab"].join(), [...new Set([1]), 2].join(), [...new Map([["a", 1]])].size());

//@ spread frozen
//= kept: the program asks for something that only Luau has
const l = table.freeze([1, 2]) as readonly number[]; const c = [...l]; c.push(3); print(c.join()); const d = [...l, 4]; d.push(5); print(d.join());

//@ spread metatable
//= kept: the program asks for something that only Luau has
const l = setmetatable([1, 2], { __index: () => 42 as never }) as unknown as number[]; const c = [...l]; print(c.size(), c[7], getmetatable(c as never) === undefined);

//@ spread table.pack like
const l = [1, 2] as number[] & { n?: number }; l.n = 2; const c = [...l, 3]; print((c as { n?: number }).n, c.size());

//@ spread holes
const l: (number | undefined)[] = [1, undefined, 3]; const c = [...l]; print(c.size(), c[2]); const d = [...l, 4]; print(d.size(), d[3], d[2]);

//@ spread after delete
const l: (number | undefined)[] = [1, 2, 3, 4]; l[1] = undefined; const d = [...l, 5]; print(d.size(), d[4], d[3]);

//@ spread as call arg spread
print(...[...[1, 2], 3]); print(math.max(...[...[1, 2], 9]));

//@ spread destructure swap
const l = [1, 2, 3]; const [a, ...rest] = [...l]; print(a, rest.join());

//@ spread in return
const f = (l: number[]) => [...l]; const l = [1]; const c = f(l); c.push(2); print(l.size(), c.size()); const g = (l: number[], x: number) => [...l, x]; print(g(l, 5).join(), l.size());

//@ spread default param
function f(l: readonly number[], c = [...l, 1]) { return c.join(); } print(f([4]));

//@ spread readonly array sorted immutable
const l: ReadonlyArray<number> = [2, 1]; const s = [...l]; s.sort(); print(l.join(), s.join());

//@ spread multi elements pending
const l = [1]; const r = [...l, 2, 3, ...l, 4, ...l]; print(r.join());

//@ spread later with prereq
const l = [1]; let i = 0; const r = [...l, i++, ...l, i++, i]; print(r.join());

//@ spread assigned to itself
let l = [1]; l = [...l, 2]; l = [...l, ...l]; print(l.join()); l = [0, ...l]; print(l.join());

//@ spread vs receiver capture
let l = [1, 2]; const g = () => { l = [7]; return 5; }; print([...l, g(), ...l].join());

//@ spread of Map values arrays
const m = new Map([["a", [1, 2]]]); const c = [...m.get("a")!]; c.push(3); print(m.get("a")!.size(), c.size());

//@ spread type any array union
const l = [1, 2] as number[] | string[]; print([...l].size(), [...l, "z"].size());

//@ spread generic
function f<T extends defined>(l: readonly T[], x: T): T[] { return [...l, x]; } print(f([1], 2).join()); function g<T extends readonly defined[]>(l: T) { return [...l].size(); } print(g([1, 2]));

//@ spread tuple type
const t: [number, string] = [1, "a"]; const u: [...typeof t, boolean] = [...t, true]; print(u[0], u[1], u[2]);

//@ spread tuple optional
const t: [number, string?] = [1]; const u = [...t, true]; print(u.size(), u[1]);

//@ hole: swap
let a = 1, b = 2, c = 3; [a, , b] = [b, c, a]; print(a, b); [, a] = [1, a + b]; print(a);

//@ spread order
//= allowed: `push` and `unshift` take spreads anywhere
const log: string[] = [];
const t = <T>(name: string, v: T) => {
	log.push(name);
	return v;
};
const a = [1];
a.push(t("x", 5), ...t("y", [6, 7]), t("z", a.size()));
print(a.join(","), log.join(""));
const c = [t("p", 0), ...t("q", a), t("r", a.push(1)), ...a, a.size()];
print(c.join(","), log.join(""));

//@ index math
const l = ["a", "b", "c"];
const i = l.indexOf("b");
print(l[l.indexOf("b") + 1], l[l.indexOf("c") - 1], l[l.indexOf("zz") + 1], l[i + 1]);
print(l.indexOf("b") * 2, l.indexOf("c") === l.size() - 1, l.indexOf("a") + l.indexOf("c"));
l.insert(l.indexOf("b") + 1, "x");
print(l.join(""), l.indexOf("x") !== l.indexOf("b"), l.indexOf("q") < l.indexOf("a"));

//@ default params order
const log: string[] = [];
const v = (s: string) => {
	log.push(s);
	return s;
};
function f(a = v("a"), { b = v("b"), c = [v("c")] } = {} as { b?: string; c?: string[] }, ...[d = v("d")]: Array<string | undefined>) {
	return [a, b, ...c, d].join("");
}
print(f(), f("x", { b: "y" }, "z"), log.join(""));

//@ copy on write
//= allowed: `push` and `unshift` take spreads anywhere
const state = { list: [1, 2], map: new Map([["a", 1]]) };
const next2 = { ...state, list: [...state.list, 3], map: new Map([...state.map, ["b", 2]]) };
state.list.push(...next2.list);
print(state.list.join(","), next2.list.join(","), next2.map.size() > 1, state.map.size() > 1);

//@ rest forward
//= own: a function is written before the first statement that may call it
//> 0:nil:0 1:1:1 3:1:3
//> 2:4:2
function inner(...args: Array<number | undefined>) { return `${args.size()}:${args[0]}:${select("#", ...args)}`; }
function outer(...args: Array<number | undefined>) { return inner(...args); }
print(outer(), outer(1), outer(1, 2, 3)); print(helper(4, 5));
function helper(...rest: number[]) { return outer(...rest); }

//@ rest push
//= allowed: `push` and `unshift` take spreads anywhere
const bag: number[] = []; function put(...n: number[]) { bag.push(...n); bag.unshift(0, ...n); return bag.push(9, ...n); }
print(put(1, 2), bag.join());

//@ rest closure
function later(...n: number[]) { return () => id3(...n); } function id3(...n: number[]) { return n.size(); }
print(later(1, 2)(), later()());

//@ string index on array
//= fixed: a text key of a list reads its field
const l = [1] as number[] & { tag?: string };
l.tag = "t";
print(l["tag"], l[0]);
const key = "tag" as const;
print(l[key]);
l["tag"] = "u";
const { tag, 0: first } = l;
print(tag, first);

//@ param destructure default fn
function f({ a = dflt(), b }: { a?: number, b: number }) { return a + b; function unused() { } } function dflt() { return 40 } print(f({ b: 2 }));

//@ set from map without some values
const teams: { team?: string }[] = [{ team: "red" }, {}, { team: "blue" }];
const s = new Set(teams.map((p) => p.team));
print(s.has("red"), s.has("blue"), s.has("green"));
const ids = new Map([["a", 1], ["c", 3]]);
const names = ["a", "b", "c"];
const found = new Set(names.map((n) => ids.get(n)));
print(found.has(1), found.has(3), found.has(2));
const byName: Record<string, number> = { a: 1, c: 3 };
const read = new Set(names.map((n) => byName[n]));
print(read.has(1), read.has(3));
const sure = new Set(names.map((n) => ids.get(n)!));
print(sure.has(1), sure.has(3));
const inBody = new Set(names.map((n) => { const id = byName[n]; return id; }));
print(inBody.has(1), inBody.has(3));
const either = new Set(names.map((n) => (n === "b" ? byName[n] : 7)));
print(either.has(7), either.has(1));
const all = new Set(names.map((n) => n + "!"));
print(all.has("a!"), all.size());

//@ map from map whose value changes the key
let id = 0;
const nextId = () => ++id;
const m = new Map([10, 20].map((x) => [id, nextId() + x]));
print(m.get(0), m.get(1), m.get(2));
function h(q: number) {
	const n = () => ++q;
	return new Map([1, 2].map(() => [q, n()]));
}
print(h(1).get(1), h(1).get(2), h(1).get(3));
let key = { k: 1 };
const keys = [key];
const change = () => { key = { k: key.k + 1 }; keys.push(key); return key.k; };
const byKey = new Map([1, 2].map(() => [key, change()]));
print(keys.map((k) => tostring(byKey.get(k))).join());

//@ lists of functions with gaps
//= kept: a list with gaps is visited in no order
const onLevel: Array<() => void> = [];
onLevel[5] = () => print("level 5");
onLevel[2] = () => print("level 2");
onLevel.forEach((run) => run());
interface Slot { use(): void }
const slots: Slot[] = [];
for (const at of [0, 1, 3, 7]) slots[at] = { use: () => print("slot", at) };
slots.forEach((slot) => slot.use());

//@ lists that grow through what one file holds
//= fixed: list methods visit what the list had at the start
const enqueue = (queue: number[], x: number) => queue.size() < 9 && queue.push(x);
const jobs = [1];
jobs.forEach((x) => enqueue(jobs, x));
print(jobs.size());
class Bullet { constructor(readonly n: number) { if (bullets.size() < 9) bullets.push(this); } }
const bullets: Bullet[] = [];
new Bullet(1);
bullets.forEach((b) => new Bullet(b.n));
print(bullets.size());
const byTeam = new Map([["red", [1]]]);
byTeam.get("red")!.forEach((x) => byTeam.get("red")!.size() < 9 && byTeam.get("red")!.push(x));
print(byTeam.get("red")!.size());
abstract class Queue { readonly items = [1]; abstract add(x: number): void; run() { this.items.forEach((x) => this.add(x)); return this.items.size(); } }
class Jobs extends Queue { add(x: number) { if (this.items.size() < 9) this.items.push(x); } }
print(new Jobs().run());

//@ a callback fills a gap of its list
//= fixed: list methods visit what the list had at the start
const slots: Array<string> = ["a", "b"];
slots[4] = "e";
const seen: string[] = [];
const see = (s: string) => { seen.push(s); if (s === "b") slots[2] = "new"; slots[seen.size() + 6] = "far"; };
slots.forEach((s) => see(s));
print(seen.filter((s) => s !== "new").join(), seen.includes("far"));

//@ set and map from map whose callback calls another module
import { label, names } from "./other";
const s = new Set(names.map((n) => label(n)));
print(s.has("a!"), s.has("b!"), s.size() < 9);
const m = new Map(names.map((n) => [n, label(n)]));
print(m.get("a"), m.get("b"), m.size() < 9);
//@@ other
export const names = ["a", "b"];
export const label = (n: string) => { if (names.size() < 9) names.push("x"); return n === "b" ? n + "!" : `${n}!`; };

//@ private functions in properties as callbacks
//= fixed: list methods visit what the list had at the start
class A { list = [1, 2, 3]; private isBig = (n: number) => n > 1; private grow = (n: number) => { if (this.list.size() < 9) this.list.push(n); return true; }; private later = (n: number) => n > 2; run() { return [this.list.filter(this.isBig).size(), this.list.filter((n) => this.later(n)).size(), this.list.filter(this.grow).size()].join(); } set() { this.later = this.grow; } change() { ({ f: this.isBig } = { f: this.grow }); } }
const a = new A(); print(a.run()); a.set(); print(a.run()); a.list = [1]; print(a.run()); a.list = [1]; a.change(); print(a.run());
class B<T> { list = [1]; private keep = (n: number) => n > 0; other(b: B<string>, c: B<number>) { c.keep = (n) => { if (c.list.size() < 9) c.list.push(n); return true; }; return [c.list.filter((n) => c.keep(n)).size(), c.list.size()].join(); } run() { return this.list.filter(this.keep).size(); } }
print(new B<string>().other(new B<string>(), new B<number>()), new B().run());

//@ lists whose values come from a metatable, as in the draft of an immutable state
//= kept: JavaScript has no metatables
import { T, P, see, seen } from "./p";
interface It { n: number; s?: string }
const mk = () => P([{ n: 1 }, { n: 2, s: "b" }, { n: 3 }] as It[]);
const l = mk();
l.forEach((x) => see(x.n)); print("forEach", seen());
T("map", () => $tuple(l.map((x) => see(x.n)).join()));
T("mapPure", () => $tuple(l.map((x) => x.n * 2).join()));
T("filter", () => $tuple(l.filter((x) => see(x.n) > 1).size(), l.filter((x) => x.n > 1).size()));
T("filterEmpty", () => $tuple(l.filter((x) => see(x.n) > 1).isEmpty(), l.filter((x) => x.n > 1).isEmpty()));
T("some", () => $tuple(l.some((x) => see(x.n) > 2), l.some((x) => x.n > 2), l.every((x) => see(x.n) < 3), l.every((x) => x.n < 3)));
T("find", () => $tuple(l.find((x) => see(x.n) === 2)?.s, l.find((x) => x.n === 2)?.s, l.findIndex((x) => see(x.n) === 2), l.findIndex((x) => x.n === 2)));
T("mapFiltered", () => $tuple(l.mapFiltered((x) => (see(x.n) > 1 ? x.n : undefined)).join()));
T("reduce", () => $tuple(l.reduce((a, x) => a + see(x.n), 0), l.reduce((a, x) => a + x.n, 0)));
seen();
T("size", () => $tuple(l.size(), l.isEmpty(), l.size() > 0, l.size() === 0, l ? 1 : 2));
let t = 0; for (const x of l) t += x.n; print("forOf", t);
t = 0; for (const [i, x] of pairs(l)) t += i * x.n; print("pairs", t);
t = 0; for (let i = 0; i < l.size(); i++) t += l[i].n; print("for", t);
t = 0; for (let i = l.size() - 1; i >= 0; i--) t = t * 10 + l[i].n; print("forDown", t);
T("sets", () => $tuple(new Set(l.map((x) => see(x.n))).size(), new Set(l.map((x) => x.n)).size(), new Map(l.map((x) => [see(x.n), x.n])).size(), new Map(l.map((x) => [x.n, 1])).size()));
const names = P(["a", "b", "c"]);
T("find", () => $tuple(names.includes("b"), names.indexOf("b"), names.indexOf("b") !== -1, names.indexOf("z") === -1));
T("join", () => $tuple(names.join("-")));
T("new", () => $tuple(new Set(names).size()));
T("last", () => $tuple(names[names.size() - 1], 1 in names, names.filterUndefined().size()));
const [a, b, ...rest] = names; print("destr", a, b, rest.size());
const args = (...v: string[]) => v.size(); print("args", args(...names));
T("max", () => $tuple(math.max(...P([1, 5, 2]))));
const { ...o } = { ...P({ a: 1, b: 2 }) }; print("obj", next(o)[0] !== undefined);
T("sort", () => $tuple(P([3, 1, 2]).map((x) => x).sort().join()));
T("optional", () => $tuple((l as It[] | undefined)?.map((x) => see(x.n)).size(), (l as It[] | undefined)?.size()));
//@@ p
export function T(name: string, f: () => LuaTuple<unknown[]>) { const r = pcall(f); print(name, ...(r as unknown as unknown[])); }
declare function setmetatable<T extends object>(t: T, m: object): T;
export function P<T extends object>(base: T): T {
	const b = base as unknown as Record<string, unknown>;
	return setmetatable({}, { __index: b, __newindex: (_: unknown, k: string, v: unknown) => { b[k] = v; }, __len: () => (base as unknown as unknown[]).size(), __iter: () => $tuple(next, base) } as never) as T;
}
let log: number[] = [];
export function see(n: number) { log.push(n); return n; }
export function seen() { const s = log.join(); log = []; return s; }

//@ maps and sets whose values come from a metatable
//= kept: JavaScript has no metatables
import { T, P } from "./p";
const m = P(new Map([["a", 1], ["b", 2]])), s = P(new Set(["x", "y"])), e = P(new Map<string, number>());
T("msize", () => $tuple(m.size(), m.size() > 0, m.size() === 0, m.size() !== 0, m.size() >= 1, m.size() < 1, !m.size()));
T("ssize", () => $tuple(s.size(), s.size() > 0, s.size() === 0, s.size() !== 0));
T("esize", () => $tuple(e.size(), e.size() > 0, e.size() === 0));
if (m.size()) print("cond"); if (s.size() > 0 && m.size() > 1) print("cond2"); if (m.size() === 0) print("empty?");
T("isEmpty", () => $tuple(m.isEmpty(), s.isEmpty(), e.isEmpty()));
T("get", () => $tuple(m.get("a"), m.has("b"), s.has("x"), s.has("q")));
let c = 0; m.forEach((v, k) => { c += v; }); s.forEach((v) => { c += 10; }); print("each", c);
for (const [k, v] of m) c += v; for (const v of s) c += 10; print("of", c);
T("spread", () => $tuple([...m].size(), [...s].size()));
m.set("c", 3); s.add("z"); print("set", m.size(), s.size(), m.delete("a"), m.size());
//@@ p
export function T(name: string, f: () => LuaTuple<unknown[]>) { const r = pcall(f); print(name, ...(r as unknown as unknown[])); }
declare function setmetatable<T extends object>(t: T, m: object): T;
export function P<T extends object>(base: T): T {
	const b = base as unknown as Record<string, unknown>;
	return setmetatable({}, { __index: b, __newindex: (_: unknown, k: string, v: unknown) => { b[k] = v; }, __len: () => (base as unknown as unknown[]).size(), __iter: () => $tuple(next, base) } as never) as T;
}

//@ lists that their callback extends without a push
//= fixed: list methods visit what the list had at the start
const count = (extend: (list: number[], n: number) => void) => { const own = [1, 2, 3]; const seen: number[] = []; own.forEach((n) => { seen.push(n); if (own.size() < 9) extend(own, n); }); return seen.size(); };
const a = [1, 2, 3]; let last = 0, n = 0; a.forEach((x) => { n++; if (a.size() < 9) [a[a.size()], last] = [x, x]; });
const b = [1, 2, 3]; b.forEach((x) => { n++; if (b.size() < 9) ({ x: b[b.size()] } = { x }); });
const c = [1, 2, 3]; c.forEach((x) => { n++; if (c.size() < 9) for (c[c.size()] of [7]) {} });
const d = [1, 2, 3]; d.forEach((x) => { n++; if (d.size() < 9) d["push"](x); });
const e = [1, 2, 3]; e.forEach((x) => { n++; if (e.size() < 9) e[e.size()] ??= x; });
class F { list = [1, 2, 3]; run() { const record = this.list as unknown as Record<number, number>; this.list.forEach((x) => { n++; if (this.list.size() < 9) record[this.list.size()] = x; }); } } const f = new F(); if (1 in f.list) f.run();
print(n, last, count((list, x) => list.push(x)), count((list, x) => { [list[list.size()]] = [x]; }));

//@ lists that get out through a method in brackets
//= fixed: list methods visit what the list had at the start
const grow = (list: readonly number[]) => { if (list.size() < 9) (list as number[]).push(0); };
const a = [1, 2, 3]; let first: readonly number[] = []; a["forEach"]((x, i, all) => { first = all; }); let n = 0; a.forEach(() => { n++; grow(first); });
const b = [3, 1, 2]; const sorted = b["sort"](); b.forEach(() => { n++; grow(sorted); });
const c = [1, 2, 3]; let last: readonly number[] = []; c["reduce"]((sum, x, i, all) => { last = all; return sum; }, 0); c.forEach(() => { n++; grow(last); });
print(n);

//@ private methods and functions that are replaced and then add to the list
//= fixed: list methods visit what the list had at the start
import { Bus } from "./bus";
class Own { list = [1, 2, 3]; private add(n: number) {} constructor() { this.add = function (this: Own, n: number) { if (this.list.size() < 9) this.list.push(n); }; } run() { let visits = 0; this.list.forEach((n) => { visits++; this.add(n); }); return visits; } }
const bus = new Bus(); bus["add"] = (n) => { if (bus.list.size() < 9) bus.list.push(n); }; print(new Own().run(), bus.run());
//@@ bus
export class Bus { list = [1, 2, 3]; private add = (n: number) => {}; run() { let visits = 0; this.list.forEach((n) => { visits++; this.add(n); }); return visits; } }

//@ a set from map whose values are missing though their type says that they are there
interface Item { id: number; kind: string } const saved = [{ id: 1, kind: "hat" }, { id: 2 } as Item, { id: 3, kind: "pet" }];
const names: Record<string, string> = { a: "Ann", b: "Bob" }; const nameOf = (id: string) => names[id]; const ids = ["a", "gone", "b"];
print(new Set(saved.map((item) => item.kind)).has("pet"), new Set(saved.map(({ kind }) => kind)).has("pet"), new Set(ids.map((id) => nameOf(id))).has("Bob"), new Set(ids.map(nameOf)).has("Bob"));
print(new Set(ids.map((id) => { let n: string; n = names[id]; return n; })).has("Bob"), new Set(ids.map((id) => { const n = names[id]; return n; })).has("Bob"), new Set(ids.map((id) => id)).size(), new Set(ids.map((id) => `${id}!`)).has("gone!"));
