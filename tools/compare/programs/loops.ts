//@ 1
let n=0; while(n++<3){ if(n===2) continue; print(n)} print(n);

//@ dow
//= fixed: `continue` in a `do … while` whose condition needs statements
let n=0; do { if(n===1) {n++; continue;} print(n); n++ } while(n<4 && n++ < 10); print(n);

//@ forcont
for(let i=0,j=10;i<j;i++,j--){ if(i%2===0) continue; print(i,j)}

//@ forclos
const fs: Array<()=>number>=[]; for(let i=0;i<3;i++){ fs.push(()=>i++); i+=0 } for(const f of fs) print(f(),f());

//@ forclos2
const fs: Array<()=>number>=[]; for(let i=0;i<6;i++){ fs.push(()=>i); if(i===2) i++; } for(const f of fs) print(f());

//@ forclos3
const fs: Array<()=>number>=[]; for(let i=0,inc=()=>{i++};i<4;inc()){ fs.push(()=>i); print(i); if(i>=1) break; i++ } print(fs[0]());

//@ 7
for(const [k,{v,w=k}] of [["a",{v:1}],["b",{v:2,w:"z"}]] as [string,{v:number,w?:string}][]) print(k,v,w);

//@ 8
let n=0; while(!n) n++; print(n); for(let k=3;k;k--) print(k); do {n--} while(n); print(n);

//@ 9
const s=new Set([1,2,2,3]); print(s.size()); s.add(4).add(5); let t=0; for(const x of s) t+=x; print(t); print(s.delete(9), s.has(1));

//@ 10
const a=[1,2,3,4,5]; for(const x of a){ if(x===2) a.remove(1); print(x) }

//@ 11
const a=[1,2]; let c=0; for(const x of a){ if(c++<3) a.push(x+10); } print(a.size());

//@ 12
const m=new Map([["a",1]]); for(const [k,v] of m) m.set(k,v+1); print(m.get("a"));

//@ 13
function f(x:number){ if(x){ let x=9; print(x) } print(x) } f(1); for(let i=0;i<1;i++){ let i=5; print(i) }

//@ 14
let i=10; for(let i=0;i<2;i++) print(i); print(i); for(const i of [1]) print(i); print(i);

//@ 15
const s="hello"; print(s[0], s[4], s[5], s[s.size()-1]); let i=0; print(s[i++],s[i++],i); for(const c of s) print(c);

//@ 16
//= kept: strings are bytes
const s="héé"; print(s[1]); let t=""; for(const c of s) t=c+t; print(t); print([...s].size());

//@ 17
for(const x of [1,2,3]){ if(x===2) continue; const f=()=>x; print(f()) }

//@ 18
const a=[1,2,3]; for(let x of a){ x*=2; print(x) } print(a.join(",")); let y=0; for(y of a){} print(y);

//@ 19
let a=[1,2]; for(const x of a){ a=[7,8,9]; print(x) }

//@ 20
for(const [i,x] of ipairs([5,6])) print(i,x); for(const [k,v] of pairs({a:1})) print(k,v);

//@ 21
for(const i of $range(1,3)) print(i); for(const i of $range(3,1,-1)) print(i); for(const i of $range(1,2.5,.5)) print(i);

//@ 22
const n=3; for(let i=0;i<n;i++) print(i); for(let i=n;i>=0;i-=2) print(i); for(let i=0;i<=1;i+=0.5) print(i); for(let i=0;i<1;i+=0.25) print(i);

//@ 23
for(let i=0;i<10;i*=2){ i++; print(i) } let z=0; for(;;){ if(z++>2) break } print(z); for(let i=0,n=2;i<n;++i) print(i);

//@ 24
const a=[1,2,3]; for(let i=0;i<a.size();i++){ if(a[i]===2) a.remove(i); } print(a.join(",")); for(let i=a.size()-1;i>=0;i--) print(a[i]);

//@ 25
const o={i:0}; for(o.i=0;o.i<3;o.i++); print(o.i); let j=0; for(j=5;j<7;j++){} print(j);

//@ 26
for(const x of [1,2]) for(const y of [1,2]){ if(y===2) break; print(x,y) }

//@ 27
for(let i=0.1;i<0.5;i+=0.1) print(i>0.35); let c=0; for(let i=0;i<1;i+=0.1) c++; print(c); c=0; for(let x=1;x>=0;x-=0.1) c++; print(c);

//@ 28
const s=new Set([1,2]); for(const x of s){ if(x===1) s.delete(2); } print(s.size()); const M=5; for(let i=M-1;i>0;i--) if(i%2===0) print(i);

//@ 29
const a:number[]=[1,2,3]; for(const [i,v] of pairs(a)) {print(i,v)}

//@ 30
enum E{A,B} for(const [k,v] of pairs(E)) {} const e=E.B as E; print(E[e], `${e}`); enum G{A=1,A2=1} print(G[1]);

//@ 31
const x=(print("a"),print("b"),3); print(x); let y=0; print((y++,y++,y)); for(let i=0,j=0;i<2;i++,j+=2,print(j));

//@ 32
function f(...r:(number|undefined)[]){ let c=0; for(const _ of [1]) c=r.size(); return c } print(f(1,2,3));

//@ 33
const fs:(()=>number)[]=[]; for(const x of [1,2,3]){ let y=x; fs.push(()=>y++); y*=10 } print(fs[0](),fs[0](),fs[1]());

//@ 34
function f(n:number){ for(const x of [1,2,3]){ if(x===n){ return x } else if(n>5) return -1; else continue } return 0 } print(f(2),f(9),f(5));

//@ 35
const f=(n:number)=>{ while(true){ if(n>3) return n; n++ } }; print(f(0)); const g=(n:number):string=>{ do{ if(n===2) return "two"; n++ }while(n<5); return "none"}; print(g(0),g(3));

//@ 36
function f(){ for(;;){ for(;;){ break } return 1 } } print(f()); function g(){ { return 2 } } print(g()); function h(){ if(true) return 3; return 4 } print(h());

//@ 37
function f(){ let c=0; do { c++; if(c<3) continue; break } while(true); return c } print(f()); let i=0; do { i++; if(i===2) continue } while(i<5); print(i);

//@ 38
//= fixed: `continue` in a `do … while` whose condition needs statements
let i=0; do { const j=i; i++; if(j===2) continue; print(j) } while(i++<5&&i!==100); print(i);

//@ 39
let i=0; do { i++; if(i===2) continue; } while([1,2,3].includes(i)); print(i);

//@ 40
const a:number[]=[]; let v:number|undefined; do { v=a.pop(); if(v===undefined) continue; } while(v!==undefined); print("ok");

//@ 41
//= fixed: `continue` in a `do … while` whose condition needs statements
let o:{n?:{v:boolean}}={n:{v:true}}; let c=0; do { c++; if(c>3){ o={} ; continue} } while(o.n?.v); print(c);

//@ 42
for(const x of [1]){ const f=()=>y; const y=x+1; print(f()) } if(true){ const f=()=>y; let y=4; y++; print(f()) }

//@ 43
let i=5; for(let j=i,i2=j;i2<7;i2++){ let i=i2*2; print(i) } print(i);

//@ 44
const s=new Set([1]); for(const x of s){ if(x<5) s.add(x+1) } print(s.size());

//@ 45
const m=new Map([[1,1]]); let c=0; for(const [k] of m){ c++; if(k<100) m.set(k+1,1) } print(m.size(),c);

//@ 46
//= fixed: a function in the head of a `for` loop can call itself
for(let i=0,f=(n:number):number=>n<=0?0:f(n-1)+1;i<1;i++) print(f(3));

//@ 47
const u=undefined as {a?:{b?:number},f?:()=>number}|undefined; print(u?.a?.b, u?.f?.()??"n", (u?.a)?.b, typeIs(u?.a,"nil"), !u?.a, u?.a?.b!==5); if(!u?.a?.b) print("y"); const v={...u?.a}; print(v.b); for(const x of (u?.a?.b!==undefined?[1]:[])) print(x);

//@ 48
const m=new Map([["x",{a:1}],["y",{a:2}]]); let t=0; for(const [,{a}] of m) t+=a; print(t); for(const [k] of m) t++; for(const e of m){ t+=e[1].a } print(t); const it:[string,number][]=[["q",1]]; for(const [k,v] of it) print(k,v); let kk="",vv={a:0}; for([kk,vv] of m){ t+=vv.a } print(t);

//@ 49
//= kept: a loop skips `undefined`
const a:(number|undefined)[]=[1,undefined,3]; print(a[2]); a[1]=5; print(a[1]); let c=0; for(const x of a){c++} print(c); const b=[undefined,2] as (number|undefined)[]; c=0; for(const x of b){c++} print(c);

//@ 50
const a=[1,2,3]; while(a.pop()) print(a.size()); let v:number|undefined; const b=[4,5]; while((v=b.pop())!==undefined) print(v); const c=[0,1]; let n=0; while(c.size()>0){ const x=c.shift()!; if(x) n+=10; if(n===10){ c.push(0); n++ } else if(c.size()===0) break } print(n);

//@ 51
const s="abc" as string; let out=""; let i=s.size()-1; while(s[i]!==undefined){ out+=s[i]; i-- } print(out);

//@ 52
interface MyArr extends Array<number>{ tag?:string } const m=[1,2] as MyArr; print(m[1],m.size()); let t=0; for(const x of m) t+=x; print(t); const [q,r]=m; print(q,r); print([...m].size());

//@ 53
//= kept: the keys of an object with numbers are numbers
const o:{[k:number]:string}={0:"a",1:"b"}; print(o[0],o[1]); const p:Record<number,number>={}; p[0]=1; p[1]=2; print(p[0],p[1]); let c=0; for(const [k,v] of pairs(p)) c+=k; print(c); type T={0:string,1:number}; const t:T={0:"z",1:2}; print(t[0],t[1]); const [x]=[t[0]]; print(x);

//@ 54
//= allowed: names that Luau reserves or can't have are renamed
const utf8=1; for(const c of "ab") print(c,utf8);

//@ 55
let x=0; for([x] of [[1]]) print(x);

//@ 56
interface N{id:number,kids:number[]} const g:Record<number,number[]>={1:[2,3],2:[4],3:[5],4:[],5:[6],6:[]}; const seen=new Set([1]); const order:number[]=[]; for(const n of seen){ order.push(n); for(const k of g[n]) seen.add(k) } print(order.size(), seen.size());

//@ 57
let x=5; const g=()=>x--; while(g()>2) print(x); print(x); do x++; while(x<4); print(x); for(;x>0;x-=2); print(x); for(let i=0,l=[1,2];i<l.size();) print(l[i++]);

//@ 58
//= refused noIndexWithoutCall
const a:(number|undefined)[]=[undefined,2,3]; for(const v of a) print(v); a.forEach;

//@ clear buffer keeps capacity through copies
let h: number[] = []; for (let i = 0; i < 100000; i++) h.push(i); h.clear(); h.push(1);
let t0 = os.clock(); for (let i = 0; i < 100; i++) h = [...h]; const per = (os.clock() - t0) / 100 * 1e6; print(per > 50 ? "slow" : "fast");

//@ spread extra fields
const l = [1, 2] as number[] & { tag?: string }; l.tag = "t"; const c = [...l]; let n = 0; for (const [k] of pairs(c as object)) n++; print(n, (c as { tag?: string }).tag);

//@ hole: for-of pairs
for (const [, v] of pairs({ a: 1 })) print(v); const _ = 3; for (const [, v] of pairs({ a: 1 })) print(v, _); for (const [k] of pairs({ a: 1 })) print(k, _);

//@ hole: for-of map
const _ = 3; for (const [, v] of new Map([["a", 1]])) print(v, _); for (const [k] of new Map([["a", 1]])) print(k, _);

//@ hole: arrays
const _ = 3; for (const [, v] of [[1, 2], [3, 4]]) print(v, _); const [, , t] = [1, 2, 3]; print(t); const [, ...r] = [1, 2, 3]; print(r.join());

//@ clone cleared buffer
const buf = new Array<number>(); for (let i = 0; i < 100000; i++) buf.push(i);
let total = 0; const t0 = os.clock(); for (let i = 0; i < 200; i++) { buf.clear(); buf.push(1, 2, 3); total += [...buf].size(); } const dt = os.clock() - t0; print(total, dt < 0.02);

//@ do continue fold
//= fixed: `continue` in a `do … while` whose condition needs statements
const seen = new Set<number>();
let n = 0;
do {
	n++;
	if (n === 2) continue;
	seen.add(n);
	print("n", n, seen.size() > 0);
} while (seen.size() < 3 && n < 10);
print(n, seen.size());

//@ do until indexof
const list = [3];
let n = 0;
do {
	n++;
	if (n === 2) continue;
	list.push(n);
} while (list.indexOf(4) === -1);
print(list.join(","));

//@ do not size
//= fixed: `continue` in a `do … while` whose condition needs statements
const m = new Map<string, number>();
let i = 0;
do {
	i++;
	if (i === 1) continue;
	m.set(`k${i}`, i);
} while (!(m.size() > 0));
print(i, m.size());

//@ while size
const set = new Set([1, 2, 3]);
let rounds = 0;
while (set.size() > 0) {
	rounds++;
	for (const v of set) {
		set.delete(v);
		break;
	}
	if (rounds === 2) continue;
	print("rest", set.size() === 0);
}
print(rounds);

//@ for size condition
const queue = [1, 2, 3];
const done = new Set<number>();
for (let i = 0; done.size() === 0; i++) {
	if (i < 2) continue;
	done.add(queue[i]!);
}
print(done.has(3), done.size() >= 1);

//@ comma push spread
//= allowed: `push` and `unshift` take spreads anywhere
const a = [1],
	b = [2];
for (let i = 0, j = 0; i < 2; i++, a.push(...b), b.push(i)) {
	if (i === 0) continue;
	print("body", i, a.join(","), b.join(","));
}
print(a.join(","), b.join(","));

//@ cond statement push
const a: number[] = [];
const flag = (x: number) => x > 1;
for (const x of [1, 2, 3]) flag(x) ? a.push(x, x) : a.unshift(-x);
print(a.join(","));

//@ empty checks nan
const nan = 0 / 0;
const m = new Map<number, number>();
print(m.size() > nan, m.size() < nan, !(m.size() < nan), !(nan > 0), !(nan === nan), !(nan !== nan));
let k = 0;
do {
	k++;
	if (k > 3) break;
} while (!(k < nan));
print(k);

//@ push maybe nothing
//= kept: a list can't hold `undefined`
function nothing(): number | undefined {
	return;
}
const list: number[] = [1];
list.push(nothing()!);
const g: Array<number | undefined> = [];
for (let i = 0; i < 3; i++) {
	i > 0 && list.push(nothing()!);
	i === 2 || list.push(i);
}
print(list.join(","));

//@ increments everywhere
let i = 0,
	j = 10;
const a = [0, 0, 0];
a[i++]!++;
(a[i++] += 5), j--;
for (; i < 5; i++, j--) {
	if (j < 8) continue;
	a.push(i, j);
}
print(a.join(","), i, j);

//@ while with prereq continue
const q = [1, 2, 3, 4];
let v: number | undefined;
const out: number[] = [];
while ((v = q.shift()) !== undefined) {
	if (v === 2) continue;
	out.push(v);
	v === 1 && q.push(9);
}
print(out.join(","));

//@ event bus
type Handler = (value: number) => boolean | void;
const handlers = new Map<string, Handler[]>();
const on = (name: string, handler: Handler) => {
	const list = handlers.get(name) ?? [];
	list.includes(handler) || list.push(handler);
	handlers.set(name, list);
	return () => {
		const at = list.indexOf(handler);
		at !== -1 && list.remove(at);
		list.isEmpty() && handlers.delete(name);
	};
};
const fire = (name: string, value: number) => {
	let handled = 0;
	for (const handler of [...(handlers.get(name) ?? [])]) {
		if (handler(value) === false) continue;
		handled++;
	}
	return handled;
};
const seen: number[] = [];
const off = on("hit", (v) => (seen.push(v), v > 1));
on("hit", (v) => {
	seen.push(-v);
});
print(fire("hit", 1), fire("hit", 2), fire("miss", 3), seen.join(","));
off();
off();
print(fire("hit", 5), seen.join(","), handlers.size() > 0);

//@ flood fill
const W = 4,
	H = 3;
const walls = new Set([0, 3, 8, 10, 11]);
function fill(start: number) {
	const seen = new Set<number>([start]);
	const queue = [start];
	let steps = 0;
	while (queue.size() > 0) {
		const at = queue.shift()!;
		steps++;
		const x = at % W,
			y = math.floor(at / W);
		for (const [dx, dy] of [
			[1, 0],
			[-1, 0],
			[0, 1],
			[0, -1],
		]) {
			const nx = x + dx,
				ny = y + dy;
			if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
			const next2 = ny * W + nx;
			if (walls.has(next2) || seen.has(next2)) continue;
			seen.add(next2);
			queue.push(next2);
		}
	}
	return [steps, seen.size()];
}
print(...(fill(1) as unknown as [number, number]));

//@ remove while iterating backwards
const list = [1, 2, 3, 4, 5, 6];
for (let i = list.size() - 1; i >= 0; i--) {
	if (list[i]! % 2 === 0) {
		list.remove(i);
		continue;
	}
	list[i]! *= 10;
}
print(list.join(","));

//@ nested ternaries unused
const log: string[] = [];
const t = (s: string, v: boolean) => (log.push(s), v);
for (const [a, b] of [
	[true, true],
	[true, false],
	[false, true],
	[false, false],
]) {
	t("a", a) ? (t("b", b) ? log.push("ab") : log.push("a!b")) : t("c", b) && log.push("!ab");
	(t("d", a) || t("e", b)) && log.push("any");
	(t("f", a) && t("g", b)) || log.push("not both");
}
print(log.join(" "));

//@ assignments in conditions
let a = 0,
	b = 0;
const next2 = () => ++a;
while ((b = next2()) < 5) {
	if (b === 2) continue;
	if ((b = b * 10) === 30) break;
}
print(a, b);
if ((a = 0) || (b = 7)) print(a, b);
(a = 3) && (b = a++) && print(a, b);

//@ for multi vars
const log: string[] = [];
for (let lo = 0, hi = 5, mid = 0; lo < hi; mid = lo + hi, lo++, hi--) {
	if (mid > 100) continue;
	log.push(`${lo}${hi}${mid}`);
}
for (let i = 0, list = [1, 2, 3]; i < list.size(); i++) {
	if (list[i] === 2) list.push(9);
	log.push(`${list[i]}`);
}
print(log.join(" "));

//@ cond while continue
let i = 0; let text = "";
while (i < 10 && !(text.size() > 6)) {
	i++;
	if (!(i % 3)) continue;
	if (i % 5 === 0 || !text) { text += `<${i}>`; continue; }
	text += i;
}
print(i, text);

//@ cond do while continue
let n = 0; let log = "";
do {
	n++;
	if (n % 2) continue;
	log += n;
} while (n < 5 && log !== "24x");
let m: number | undefined = 3;
do { log += `m${m}`; m = m > 1 ? m - 1 : undefined; if (m === 1) continue; log += "."; } while (m);
print(n, log, m);

//@ cond do while prereqs
//= fixed: `continue` in a `do … while` whose condition needs statements
const queue = [3, 0, 5, 0, 2];
let sum = 0; let item: number | undefined;
do { item = queue.pop(); if (item === 0) continue; sum = sum * 10 + (item ?? 0); } while (queue.size() > 0 && (item = queue.shift()) !== undefined);
print(sum, item, queue.size());

//@ cond for empty parts
let s = "";
for (let k = 0, stop = false; !stop && k < 9; k++) { if (k === 2) continue; if (k === 5) stop = true; s += k; }
for (let a = 3, b = 0; a && b < 9; a--, b += a) s += `|${a}${b}`;
print(s);

//@ chain while
interface Node { value: number; next?: Node }
let node: Node | undefined = { value: 1, next: { value: 2, next: { value: 3 } } };
let total = 0;
while (node?.next) { total += node.value; node = node.next; if (total === 1) continue; total += 100; }
print(total, node?.value);
let depth = 0; let cur: Node | undefined = { value: 1, next: { value: 2 } };
do { depth++; cur = cur?.next; } while (cur?.value);
print(depth);

//@ not has
const set = new Set<number>([1]); const x = 1; if (!set.has(x)) print("no"); if (!(set.has(x) && x > 5)) print("yes"); const missing = !set.has(2); const both = !set.has(2) && set.has(1); print(missing, both); while (!set.has(7)) set.add(set.size() + 5);

//@ string index on array
//= fixed: a text key of a list reads its field
const l = [1] as number[] & { tag?: string };
l.tag = "t";
print(l["tag"], l[0]);
const key = "tag" as const;
print(l[key]);
l["tag"] = "u";
const { tag, 0: first, ["tag"]: again } = l;
print(tag, first, again);
const names = ["a", "b"];
for (let i = 0; i < names.size(); i++) print(names[i], names[(i as unknown) as 0 | 1]);
delete l["tag"];
print(l["tag"]);

//@ for head
let i = 0, j = 0; for ((i = 1), (j = 9); i < j; i++, j--) { if (i === 3) continue; print(i, j); } for (i = 0; i < 3; (i++)) print(i);

//@ plain
const arr = [1, 2, 3]; for (let i = 0; i < arr.size(); i++) print(arr[i]);

//@ continue break
const arr = [1, 2, 3, 4, 5]; for (let i = 0; i < arr.size(); i++) { if (i === 1) continue; if (i === 3) break; print(arr[i]); }

//@ body writes
const n = [10][0]; for (let i = 0; i < n; i++) { if (i === 2) i += 3; print(i); }

//@ captured
const fns: (() => number)[] = []; const n = [4][0]; for (let i = 0; i < n; i++) { if (i === 1) continue; fns.push(() => i); } for (const f of fns) print(f());

//@ captured and written
const fns: (() => number)[] = []; const n = [8][0]; for (let i = 0; i < n; i++) { fns.push(() => i); if (i === 2) { i = 5; continue; } i += 0; } for (const f of fns) print(f());

//@ captured write in closure
const n = [8][0]; const fns: (() => number)[] = []; for (let i = 0; i < n; i++) { const bump = () => { i += 1; return i }; if (i === 2) bump(); fns.push(bump); } for (const f of fns) print(f(), f());

//@ shadow body level
const n = [3][0]; for (let i = 0; i < n; i++) { let j = i; { const i = 7; j += i } print(j) }
for (let i = 0; i < n; i++) { const i = 5; print(i); }

//@ shadow other name
let step = 2; const n = [6][0]; for (let i = 0; i < n; i += step) { print(i); if (i === 2) { const step = 100; print(step); continue; } }
for (let i = 0; i < n; i += step) { const step = 100; print(i, step); }

//@ cond prereqs
const q = [3, 2, 1, 0, 5]; for (let i = 0, x: number | undefined; (x = q[i]) !== undefined && x > 0; i++) { if (x === 2) continue; print(x); }

//@ inc closure no capture var
const n = [3][0]; function t(f: () => number) { return f() } for (let i = 0; i < n; i += t(() => 1)) { print(i); }
for (let i = 0; i < n; i += t(() => 1)) { if (i === 1) continue; print(i); }

//@ init closure
const n = [3][0]; let g = () => 0; for (let i = 0, h = () => i; i < n; i++) { g = h; if (i === 1) continue; print(i, h()); } print(g());

//@ recursive init mutual
//= fixed: a function in the head of a `for` loop can call itself
for (let i = 0, f = (n: number): number => n <= 0 ? 0 : g(n - 1) + 1, g = (n: number): number => f(n); i < 2; i++) print(f(3), g(2));

//@ recursive init written
//= fixed: a function in the head of a `for` loop can call itself
for (let i = 0, f = (n: number): number => n <= 0 ? 0 : f(n - 1) + 1; i < 2; i++, f = (n) => n * 2) print(f(3));

//@ two pointers
const a = [1, 2, 3, 4, 5]; for (let i = 0, j = a.size() - 1; i < j; i++, j--) { if (i === 0) continue; [a[i], a[j]] = [a[j], a[i]]; } print(a.join(","));

//@ trailing comment after break
const n = [3][0]; for (let i = 0; i < n; i++) { print(i); if (i === 1) { continue; /* go on */ } break; // done
}

//@ return in loop
function f(xs: number[]) { for (let i = 0; i < xs.size(); i++) { return xs[i]; // first
 } return 0; } print(f([5, 6]), f([]));

//@ no init
let i = 0; const n = [3][0]; for (; i < n; i++) { if (i === 1) continue; print(i); } print(i);

//@ no cond
for (let i = 0; ; i++) { if (i === 1) continue; if (i > 3) break; print(i); }

//@ no inc
const n = [3][0]; for (let i = 0; i < n;) { print(i); i++; }

//@ empty
for (; ;) { break; } print("x");

//@ nested labels
const n = [3][0]; for (let i = 0; i < n; i++) { for (let j = 0; j < n; j++) { if (j === 1) continue; if (i === 1) break; print(i, j); } if (i === 1) continue; print("end", i); }

//@ shorthand capture
const n = [2][0]; const cs: (() => { i: number })[] = []; for (let i = 0; i < n; i++) { cs.push(() => ({ i })); } for (const c of cs) print(c().i);

//@ const captured
const n = [2][0]; const cs: (() => number)[] = []; for (let i = 0, len = n; i < len; i++) { cs.push(() => len + 1); } for (const c of cs) print(c());

//@ inc prereqs
const n = [6][0]; let k = 0; for (let i = 0; i < n; i += k++) { if (i === 1) continue; print(i, k); }

//@ inc logical
const n = [6][0]; let k = 0; for (let i = 0; i < n; i > 2 ? i += 2 : i++) { if (i === 1) continue; print(i); }

//@ inc call
const n = [6][0]; let i = 0; function nxt() { i++; } for (; i < n; nxt()) { if (i === 1) continue; print(i); }

//@ destructure
const n = [4][0]; for (let [a, b] = [0, 10]; a < n; [a, b] = [a + 1, b - 1]) { if (a === 1) continue; print(a, b); }

//@ hoisted fn in body
//= fixed: a function is written before the first statement that may call it
const n = [3][0]; for (let i = 0; i < n; i++) { print(g()); if (i === 1) continue; function g() { return i * 2 } }

//@ many continues
const n = [30][0]; let c = 0; for (let i = 0, j = 1; i < n; i = i + j, j = (j % 3) + 1) { if (i === 1) continue; if (i === 2) continue; if (i === 3) continue; if (i === 4) continue; if (i === 6) continue; c += i; } print(c);

//@ single statement body
const n = [5][0]; for (let i = 0; i < n; i++) if (i % 2 === 0) continue; else print(i);

//@ nan loop and float
for (let x = 0.5; x < 2; x += 0.5) print(x);

//@ nullish in for inc
let q: number | undefined; for (let i = 0; i < [2][0]; q ??= i, i++) { } print(q);

//@ while with functions
//= fixed: a function is written before the first statement that may call it
let i = 0; while (next2()) { print(i); if (i === 2) { bye(); break; function bye() { print("bye", i) } } } function next2() { i++; return i < 5 }

//@ a call right after a loop
//= fixed: a `;` stands between `until f()` and a line that starts with `(`
let n = 0; const done = () => n > 2;
do { n++; } while (!done());
(() => { print("after", n); })();


//@ bounds: outer changes
for (let i = 0; i < 6; i++) { if (i === 2) i = 2.5; for (let j = i; j < 5; j++) print(i, j); }

//@ bounds: outer pattern
for (let i = 0; i < 6; i++) { if (i === 2) [i] = [2.5]; for (let j = i; j < 5; j++) print(i, j); }

//@ bounds: outer closure
for (let i = 0; i < 6; i++) { const f = () => { i += 0.5; }; if (i === 2) f(); for (let j = i; j < 5; j++) print(i, j); }

//@ bounds: outer half
for (let i = 0; i < 3; i += 0.5) { for (let j = i; j < 3; j++) print(i, j); }

//@ bounds: outer assign
for (let i = 0; i < 4; i = i + 1.5) { for (let j = i; j < 3; j++) print(i, j); }

//@ bounds: strings
for (let s = "a"; s < "aaaa"; s += "a") print(s);

//@ bounds: generator
function* g(n: number) { const more = () => { n += 1; }; for (let i = 0; i < n; i++) { if (i < 2) more(); yield i; } } print([...g(2)].join());
function* h(n: number) { for (let i = 0; i < n; i++) { yield n; } n += 1; for (let i = n; i > 0; i--) yield i; } print([...h(2)].join());

//@ bounds: written before and after
function f(n: number) { n *= 2; for (let i = 0; i < n; i++) print(i); n = 1.5; for (let i = 0; i < n; i++) print("b", i); [n] = [3]; for (let i = 0; i < n; i++) { print("c", i); for (n of [2]) print(n); } } f(1.5);

//@ bounds: outer function
function f(n: number) { const run = () => { for (let i = 0; i < n; i++) print(i); }; run(); n = 1; run(); } f(2);

//@ bounds: sides
let log = ""; const a = (x: number) => { log += x; return x; }; for (let i = a(1); i < a(3); i++) log += "."; for (let i = a(5) - 1; i >= 0; i--) log += "-"; print(log);

//@ bounds: closures
const fs = new Array<() => number>(); const n = [3][0]; for (let i = 0; i < n; i++) fs.push(() => i * 10); print(fs.map((f) => f()).join()); function t(c: number) { const gs = new Array<() => number>(); for (let i = c; i >= 0; i--) { if (i === 1) continue; gs.push(() => i); } return gs.map((f) => f()).join(); } print(t(3));

//@ bounds: zero and nan
const zero = [0][0]; for (let i = 0; i < zero; i++) print("never"); const nan = 0 / 0; for (let i = 0; i < nan; i++) print("never"); for (let i = 0; i > -nan; i--) print("never"); for (let i = nan; i <= 3; i++) print("never"); const inf = math.huge; for (let i = 0; i < inf; i++) { if (i > 2) break; print(i); }

//@ bounds: return and try
function f(n: number) { for (let i = 0; i < n; i++) { try { if (i === 1) continue; if (i === 3) return i; } finally { print("f", i); } } return -1; } print(f(5), f(1.2));

//@ bounds: await
async function f(n: number) { let t = 0; for (let i = 0; i < n; i++) { await Promise.resolve(i); t += i; } return t; } f(3).then((x) => print(x)); 

//@ bounds: hoisted
function use() { for (let i = 0; i < late; i++) print(i); } const late = [2][0]; use();

//@ bounds: let at top
let top = 2; for (let i = 0; i < top; i++) print(i); top = 3; for (let i = 0; i < top; i++) print(i); const s2 = () => { for (let i = 0; i < top; i++) print("x", i); }; s2(); top = 1; s2();

//@ bounds: enum
enum E { A = 2, B = 4 } for (let i = E.A as number; i < E.B; i++) print(i); const e = E.B; for (let i = 0; i < e; i++) print(i);
