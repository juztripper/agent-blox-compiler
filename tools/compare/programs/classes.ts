//@ 1
class A { x=1; y=this.x+1; constructor(){ print("A",this.x,this.y); this.init() } init(){print("A.init")} } class B extends A { z=5; constructor(){ print("B pre"); super(); print("B",this.z) } init(){ print("B.init",this.z) } } new B();

//@ 2
class A { m(){return "A"} } class B extends A { m(){ return "B"+super.m() } n(){ return (()=>super.m())() } } print(new B().m(), new B().n());

//@ 3
class A { static s=1; static { A.s+=10; print("block",this.s) } static t=A.s+1; static m(){return this.t} } print(A.s,A.t,A.m());

//@ 4
class A { static c=0; static inc(){ return ++this.c } } class B extends A {} B.inc(); print(A.c,B.c); A.inc(); print(A.c,B.c);

//@ 5
class A { toString(){return "hi"} } print(`${new A()}`); print(tostring(new A()));

//@ 6
const C=class { v=3; g(){return this.v} }; print(new C().g()); const D=class Named { static x=2; static g(){return Named.x} }; print(D.g());

//@ 7
class A { f=()=>this.v; v=9; } const {f}=new A(); print(f());

//@ 8
abstract class A { abstract n():number; run(){ return this.n()*2 } } class B extends A { n(){return 21} } print(new B().run());

//@ 9
class A { constructor(public a:number, private b=a+1){ } sum(){return this.a+this.b} } print(new A(3).sum());

//@ 10
class A { m(){return 1} } class B extends A {} class C extends B { m(){return super.m()+1}} print(new C().m(), new C() instanceof A, new B() instanceof C);

//@ 11
class A { x?:number; constructor(){ print(this.x) } } class B extends A { x=5; constructor(){super(); print(this.x)} } new B();

//@ 12
class A { constructor(n:number){ if(n>0) return; print("rest") } } new A(1); new A(0);

//@ 13
class A { constructor(){ return {x:5} as never } x=1 } print(new A().x);

//@ 14
class Base { constructor(public n:number){} static create(){ return new this(4) } } class D extends Base{ d=this.n*2 } print((D.create() as D).d);

//@ 15
function mix<T extends new(...a:never[])=>object>(B:T){ return class extends (B as unknown as new()=>{base():string}) { ext(){return this.base()+"!"} } } class Q{base(){return "q"}} print(new (mix(Q))().ext());

//@ 16
class A { m(this:A,x:number){return x} opt?():number } const a=new A(); print(a.opt?.()); print(a.m?.(3));

//@ 17
class A { static m(){return "Am"} } class B extends A { static m(){return "B"+super.m()} } print(B.m());

//@ 18
class A { x=1 } class B extends A { constructor(readonly z:number){ super(); this.x+=z } } print(new B(4).x);

//@ 19
class A { private static inst?:A; n=0; static get2(){ return (this.inst ??= new A()) } } A.get2().n++; A.get2().n++; print(A.get2().n);

//@ 20
class A{ n=0; inc(){this.n++; return this} } print(new A().inc().inc().n);

//@ 21
class A { x: number; constructor(){ const f=()=>{ this.x=5 }; this.x=0; f() } } print(new A().x);

//@ 22
//= refused expectedMethodGotFunction
class P { v="p"; get1(){return this.v} } class C extends P { v="c"; get1=()=>"own" } print(new C().get1());

//@ 23
class P { hello(){return "P"} } class C extends P { m = super.hello(); } print(new C().m);

//@ 24
class A { static a = 1; static b = this.a + 1; static f = () => this.b } print(A.f());

//@ 25
class A { static self = new A(); v=3; static val = A.self.v } print(A.val);

//@ 26
class A { m(){return "m"} } const k = "m" as const; print(new A()[k]()); const mm = new A(); const kk = "m" as "m"; print(mm[kk]?.());

//@ 27
class V { constructor(public x:number){} add(o:V){return new V(this.x+o.x)} } let v=new V(1); print(v.add(v=new V(10)).x, v.x);

//@ 28
class A{ x?:A; v=1; g(){return this.x} } const a=new A(); a.x=new A(); print(a.g()?.v, a.g()?.g()?.v, a.g()!.g()?.g()!.v);

//@ 29
const f=()=>x; const x=3; print(f()); class A{ static mk(){return new B()} } class B{v=1} print(A.mk().v);

//@ 30
//= refused expectedFunctionGotMethod
class A{x=1;m(){return 2}} const o={...new A()} as {x:number,m?:()=>number}; print(o.x,o.m===undefined);

//@ 31
function dec(n:string){ print("eval",n); return (...a:unknown[])=>{print("apply",n)} } @dec("c1") @dec("c2") class A{ @dec("p") x=1; @dec("m") m(@dec("a1") a:number,@dec("a2") b:number){} @dec("s") static s(){} constructor(@dec("k") z:number){} }

//@ 32
//= fixed: a property initializer reads the variable around the class, not the constructor's
const y=1; class A { x=y; constructor(y:number){ print(y) } } print(new A(50).x);

//@ 33
//= fixed: a property initializer reads the variable around the class, not the constructor's
const y=1; class A { x=()=>y; constructor(y:number){ y++; const z=y } } print(new A(50).x());

//@ 34
//= fixed: a property initializer reads the variable around the class, not the constructor's
const y=1; class A { constructor(public x:number, y=2){} q=y } print(new A(50).q);

//@ 35
//= fixed: a property initializer reads the variable around the class, not the constructor's
const y=1; class B{} class A extends B{ q=y; constructor(){ const y=7; super(); print(y) } } print(new A().q);

//@ 36
class A { m(){return 1} } class B extends A { m(){ return super["m"]()+1 } } print(new B().m());

//@ 37
class A { constructor(public a:number,public b:number,...r:number[]){ print(r.size()) } } class B extends A{} class C extends A{ constructor(){ super(...([1,2,3,4] as [number,number,number,number])) } } print(new B(1,2,3).a, new C().b); const args=[7,8] as [number,number]; print(new A(...args).b);

//@ 38
class A { constructor({x,y=2}:{x:number,y?:number},public z=x+y){} } print(new A({x:1}).z);

//@ 39
let A=class { static n=1; m(){return A.n} }; const o=new A(); A=class{ static n=2; m(){return 0} }; print(o.m());

//@ 40
class A { static n=1; static f(){ return A.n } m(){ return A.f() } } const Z=A; print(new Z().m());

//@ 41
class A { v=1; m(){ return [1,2].map(x=>x+this.v).join(",") } n(){ const s=this; function k(){return s.v} return k() } } print(new A().m(),new A().n());

//@ 42
//= kept: a field that is declared without a value isn't set
class P{ constructor(){ this.setup() } setup(){} } class C extends P{ list:number[]=[]; extra?:number; setup(){ this.extra=5 } } print(new C().extra);

//@ 43
class C{ a; constructor(){ this.a=1; } b=2 } const c=new C(); print(c.a,c.b); class D { declare z:number; w!:number } print(new D().w);

//@ 44
class A { static x=1; static y=A.x+1; static { class Inner{ static z=A.y } A.x=Inner.z } } print(A.x,A.y);

//@ 45
class A{ equals(o:A){return this===o} } const a=new A(); print(a.equals(a),a.equals(new A()));

//@ 46
abstract class S{ static count=0; id=++S.count } class T extends S{} new T(); new T(); print(new T().id,T.count);

//@ 47
class E{ constructor(readonly msg:string){} toString(){return this.msg} } class F extends E{ } print(`${new F("m")}`); class G extends E{ toString(){return "G"+super.toString()} } print(`${new G("m")}`);

//@ 48
function f(this:{v:number},a:number){return this.v+a} const o={v:1,f}; print(o.f(2)); class Q{v=5;f=f} print(new Q().f(1));

//@ 49
interface I{ cb:(x:number)=>number; m(x:number):number } class A implements I { cb=(x:number)=>x; m(x:number){return x*2} } const i:I=new A(); print(i.cb(1),i.m(2)); const {cb}=i; print(cb(3));

//@ 50
class A { constructor(private readonly cb:(n:number)=>number){} run(){ return this.cb(3) } } print(new A(n=>n+1).run());

//@ 51
class A { static readonly m=new Map<string,number>([["a",1]]); static g(k:string){ return A.m.get(k) } } print(A.g("a")); class B{ x=[1,2,3].map(v=>v*2) } print(new B().x[2]);

//@ 52
class A { x = 1; constructor() { const x = 5; const f = () => this.x + x; print(f()) } } new A();

//@ 53
//= refused noNewTarget
class A{ constructor(){ print(new.target===A) } } new A();

//@ 54
//= refused noPrivateIdentifier
class A{ #x=1; g(){return this.#x} } print(new A().g());

//@ 55
//= refused noAutoAccessorModifiers
class A{ accessor x=1 } print(new A().x);

//@ 56
//= refused noReservedClassFields
class A{ static new(){return 1} constructor(){} } print(A.new());

//@ 57
//= refused noReservedClassFields
class A{ new(){return 1} } print(new A().new());

//@ 58
//= refused noReservedClassFields
class A{ static __index=5; x=1; } print(new A().x);

//@ 59
//= refused noReservedClassFields
class A{ __index=5; x=1; m(){return 1} } print(new A().m());

//@ 60
declare const q:number; declare function zz():void; abstract class A{ abstract x:number; abstract y():void } interface I{} type T=1; print("ok");

//@ 61
print(((x:number)=>x+1)(2)); print((()=>({a:1}))().a); print([1,2,3][1],{a:5}.a,"abc"[1],`x${1}`.size(), [[1,2],[3]][0][1]); new (class{ constructor(){print("anon")}})(); print((new (class{x=7})).x);

//@ 62
const A=class{ static s=1; }; const f=()=>class{ v=1 }; print(new (f())().v, A.s); const m={C:class{ v=2 }}; print(new m.C().v);

//@ 63
const fnn=(cb:(this:void,x:number)=>void)=>cb(1); class A{ v=3; m=(x:number)=>{print(this.v+x)} } fnn(new A().m); const o={v:1,go(){ fnn(x=>print(this.v+x)) }}; o.go();

//@ 64
//= refused noIndexWithoutCall
class A{ private constructor(readonly v:number){} static of(v:number){return new A(v)} } print(A.of(3).v); const mk=A.of;

//@ 65
class A{ static end(){return 1} } print(A.end()); const o={end(){return 4}, then:()=>5, ["repeat"](){return 6}}; print(o.end(),o.then(),o.repeat());

//@ 66
class P{ end(){return 1} } class Q extends P{ end(){ return super.end()+1 } } print(new Q().end());

//@ 67
//= allowed: names that Luau reserves or can't have are renamed
const A=class error{}; print(1);

//@ 68
class A{ static i?:A; n=1; get2(){return this} } print(A.i?.n); A.i=new A(); print(A.i?.get2()?.get2().n); A.i.n+=A.i?.n; print(A.i.n); print((A.i as A|undefined)?.get2().n===2?1:0);

//@ 69
class A{ cb?:(x:number)=>number; m?():number; go(){ print(this.cb?.(1), this.m?.()) } } const a=new A(); a.go(); a.cb=x=>x+1; a.go();

//@ 70
let f1=(n:number)=>`a${n}`; const r=f1((f1=(n)=>`b${n}`,1)); print(r); let o={m:(n:number)=>`o${n}`}; print(o.m((o={m:n=>`p${n}`},2))); class A{ constructor(public n:number){} m(x:unknown){return this.n} } let c=new A(1); print(c.m(c=new A(2)),c.n); let K=A; print(new K((K=class extends A{},3)).n);

//@ 71
class A{ static count=0; static readonly all:A[]=[]; readonly id; constructor(){ this.id=A.count++; A.all.push(this) } } new A(); new A(); print(A.all.size(),A.all[1].id); class S extends A{ static count=100 } new S(); print(A.count,S.count,S.all.size());

//@ 72
class A{ protected x=1; swap(o:A){ [this.x,o.x]=[o.x,this.x]; return this.x } setX(v:number){this.x=v; return this} } print(new A().setX(5).swap(new A().setX(7)));

//@ 73
abstract class Shape{ abstract area():number; describe(){ return `${this.kind()}:${this.area()}` } protected kind(){return "shape"} } class Sq extends Shape{ constructor(private s:number){super()} area(){return this.s**2} protected kind(){ return "sq/"+super.kind() } } const shapes:Shape[]=[new Sq(2)]; print(shapes.map(s=>s.describe()).join()); print(shapes[0] instanceof Sq, ({} as object) instanceof Shape, (5 as unknown) instanceof Shape);

//@ 74
class A{ static create<T extends A>(this:new()=>T){ return new this() } hi(){return "A"} } class B extends A{ hi(){return "B"} } print(B.create().hi());

//@ 75
class A{ constructor(cb:()=>void){ cb() } } class B extends A{ y=1; constructor(){ let q=0; super(()=>{q=5}); print(q,this.y) } } new B(); class C extends B{ z=(()=>{ return this.y+1 })() } print(new C().z);

//@ 76
//= fixed: a property initializer reads the variable around the class, not the constructor's
let e=0; class Cn{ constructor(name:string){ this.label=name } label; } const name="outer"; class Dd{ tag=name; constructor(name:string){ print(name) } } print(new Dd("inner").tag,new Cn("z").label);

//@ 77
//= fixed: a property initializer reads the variable around the class, not the constructor's
class A{ x=1; constructor(readonly name:string){} } class B extends A{ greeting=`hi ${name2}`; constructor(name2:string){ super(name2); } } const name2="global"; print(new B("bob").greeting);

//@ 78
class A{ [k:string]:number; static {} } const a=new A(); a["q"]=1; print(a.q); class B{ declare x:number; y!:string; readonly z?:number } print(new B().z);

//@ 79
//= kept: a field that is declared without a value isn't set
print("a" in {a:1}, !("b" in ({a:1} as object))); class C{ x?:number; m(){} } print("m" in new C(), "x" in new C());

//@ this arrow
class A { k = 3; list = [1, 2]; go() { return this.list.map((x) => x * this.k).join(); } } print(new A().go());

//@ new expression result
class A { constructor(public n: number) {} } print([1, 2].map((x) => new A(x))[1].n); [1].forEach((x) => new A(x));

//@ class state
class C { l = [1, 2, 3]; n = 0; run() { return this.n + this.l.filter((x) => { this.n += x; return this.n > 1; }).size() + this.n; } } print(new C().run());

//@ this in class static
class A { static n = 2; static r = [1, 2].map((x) => x * A.n); } print(A.r.join());

//@ spread in class field
class A { static base = [1]; l = [...A.base, 2]; } const a = new A(); a.l.push(3); print(A.base.size(), a.l.join(), new A().l.size());

//@ object spread precedent
class A { x = 1; m() { return 2; } } const a = new A(); const o = { ...a }; print((o as { m?: unknown }).m === undefined, o.x);

//@ body class
print([1, 2].map((x) => { class A { v = x; } return new A().v; }).join());

//@ this receiver
class A { l = [1, 2]; go() { let s = 0; this.l.forEach((x) => { s += x; this.l = []; }); return s; } size2() { return this.l.size(); } } const a = new A(); print(a.go(), a.size2());

//@ super call in callback
class B { v(x: number) { return x; } } class A extends B { v(x: number) { return [x, 1].map((y) => super.v(y) + 1).join() as unknown as number; } } print(new A().v(3));

//@ static this
class A { static k = 2; static go() { return [1, 2].map((x) => x * this.k).join(); } } print(A.go());

//@ class field initializers
class A { a = [1, 2].map((x) => x + this.k()); k() { return 3; } static s = [1, 2].filter((x) => x > 1); } print(new A().a.join(), A.s.join());

//@ decorator arg inline
const d = (n: number[]) => (t: unknown) => { print(n.join()); }; @d([1, 2].map((x) => x + 1)) class A {} print(A !== undefined);

//@ class fields cb
//= fixed: a property initializer reads the variable around the class, not the constructor's
const suffix = "!";
class A {
	names = ["a", "b"].map((n) => n + suffix);
	count = this.names.size();
	all: string[] = [...this.names, "z"];
	constructor(
		readonly suffix: string,
		n: number,
	) {
		this.names.forEach((x) => n > 1 && this.all.push(x + suffix));
	}
}
const a = new A("?", 2);
print(a.names.join(","), a.count, a.all.join(","), a.suffix);

//@ class hoist static cb
class Shape {
	static all = new Map<string, Shape>();
	static names() {
		const out: string[] = [];
		Shape.all.forEach((s, k) => out.push(k + s.sides));
		out.sort();
		return out.join(",");
	}
	constructor(
		readonly name: string,
		readonly sides: number,
	) {
		Shape.all.has(name) || Shape.all.set(name, this);
	}
	is(other: Shape) {
		return !(this === other) && this.sides === other.sides;
	}
}
const a = new Shape("a", 3),
	b = new Shape("b", 3),
	c = new Shape("a", 4);
print(Shape.names(), a.is(b), a.is(a), b.is(c), Shape.all.size() > 1);

//@ class new shadow params
//= allowed: `push` and `unshift` take spreads anywhere
class table2 {
	items: number[];
	constructor(items: number[], self2 = 1, ...rest: number[]) {
		this.items = [...items, ...rest, self2];
		this.items.forEach((x) => x > 5 && rest.push(x));
		this.items.push(...rest);
	}
}
print(new table2([1, 6], 7, 8).items.join(","), new table2([]).items.join(","));

//@ derived class cb
class Base {
	log: string[] = [];
	constructor(names: string[]) {
		names.forEach((n) => this.add(n));
	}
	add(n: string) {
		this.log.push(n);
	}
}
class Derived extends Base {
	extra = [1, 2].map((x) => x + 1);
	names = "field";
	constructor(names: string[], n: number) {
		super([...names, "d"]);
		n > 1 && this.add(this.names);
	}
	add(n: string) {
		super.add(n + "!");
	}
}
const d = new Derived(["a"], 2);
print(d.log.join(","), d.extra.join(","), d.names);

//@ user forEach class
class Bag {
	private items = [1, 2, 3];
	forEach(cb: (x: number) => boolean | undefined) {
		for (const x of this.items) {
			if (cb(x) === false) return "stopped";
		}
		return "all";
	}
}
const seen: number[] = [];
const bag = new Bag();
for (let i = 1; i < 3; i++) print(bag.forEach((x) => (seen.push(x), x < i)));
print(bag.forEach((x) => x < 5 && seen.push(x) > 0));
print(seen.join(","));

//@ user push method
//= refused noPrecedingSpreadElement
class Log {
	lines: string[] = [];
	push(...lines: string[]) {
		this.lines.push(...lines);
		return this;
	}
}
const log = new Log();
const more = ["b", "c"];
log.push("a", ...more).push(...more, "d");
more.forEach((m) => log.push(m + "!"));
print(log.lines.join(","));

//@ class expression and new
const make = (n: number) =>
	class {
		v = [n, n + 1].filter((x) => x > n);
		w = n;
		z = n > 1 && this.v.push(n);
		constructor(readonly k = n * 2) {}
	};
const A = make(1),
	B = make(5);
const a = new A(),
	b = new B(1);
print(a.v.join(","), a.w, a.k, b.v.join(","), b.w, b.k, a.z, b.z);

//@ class return ctor
//= allowed: `push` and `unshift` take spreads anywhere
class Cached {
	static made = new Map<number, Cached>();
	list: number[] = [];
	n = 0;
	k!: number;
	constructor(k: number) {
		const old = Cached.made.get(k);
		if (old) return old;
		this.k = k;
		Cached.made.set(k, this);
	}
}
const a = new Cached(1);
a.list.push(...[1, 2]);
print(new Cached(1) === a, new Cached(2) === a, new Cached(1).list.size(), Cached.made.size() > 1);

//@ field names like ctor
//= allowed: `push` and `unshift` take spreads anywhere
const items = [1, 2],
	n = 3;
class Inv {
	total = items.reduce((a, b) => a + b, n);
	has = (x: number) => items.indexOf(x) !== -1;
	copy = [...items, n];
	constructor(items: number[], n: number) {
		this.copy.push(...items, n);
		items.forEach((x) => this.has(x) || this.copy.push(-x));
	}
}
const inv = new Inv([2, 9], 7);
print(inv.total, inv.has(1), inv.has(9), inv.copy.join(","));

//@ this in callbacks
class Team {
	members = ["a", "b"];
	scores = new Map<string, number>();
	total = 0;
	reset() {
		this.members.forEach((m) => this.scores.set(m, 0));
		return this;
	}
	add(name: string, n: number) {
		const has = this.scores.has(name);
		has && this.scores.set(name, this.scores.get(name)! + n);
		has || this.members.push(name);
		has || this.scores.set(name, n);
		this.members.forEach((m) => (this.total += this.scores.get(m)!));
		return this;
	}
	best() {
		let best: string | undefined;
		this.scores.forEach((score, name) => {
			if (best === undefined || score > this.scores.get(best)!) best = name;
		});
		return best;
	}
	grow() {
		this.members.forEach((m, i) => i < 2 && this.members.push(m + i));
		return this.members.join(",");
	}
}
const team = new Team().reset().add("a", 5).add("c", 2);
print(team.total, team.best(), team.grow(), team.scores.size() >= 1);

//@ static and super
class Base {
	static count = 0;
	static readonly made: Base[] = [];
	protected parts: string[] = [];
	constructor() {
		Base.count++;
		Base.made.push(this);
		this.init();
	}
	init() {
		this.parts.push("base");
	}
	show() {
		return this.parts.join("+");
	}
}
class Child extends Base {
	init() {
		super.init();
		["x", "y"].forEach((p) => this.parts.push(p));
	}
	show() {
		return `<${super.show()}>`;
	}
}
class Leaf extends Child {
	private extra = ["z"].map((p) => p + Base.count);
	show() {
		return [super.show(), ...this.extra].join(" ");
	}
}
print(new Base().show(), new Child().show(), new Leaf().show(), Base.count, Base.made.size() === 3);

//@ static with callbacks
//= fixed: a callback that adds to the list only sees the values that were there at the start
const base = [1, 2];
class S {
	static all = base.map((x) => x + 1);
	static readonly by = new Map(S.all.map((x) => [x, `n${x}`] as [number, string]));
	static {
		S.all.forEach((x) => x > 2 && S.all.size() < 50 && S.all.unshift(x * 10));
	}
	static find(n: number) {
		return S.by.get(n) ?? "none";
	}
	own = S.all.size();
}
print(S.all.join(","), S.find(2), S.find(9), new S().own);

//@ rest class
class Base { sum: number; constructor(...n: number[]) { this.sum = n.reduce((a, b) => a + b, 0); } }
class Sub extends Base { label = "sub"; constructor(public name: string, ...n: number[]) { super(...n); this.sum += 100; } more(...n: number[]) { return new Sub(this.name + "!", this.sum, ...n); } }
const sub = new Sub("a", 1, 2); const more = sub.more(3, 4); print(sub.sum, more.sum, more.name, more.label);

//@ static assign
//= allowed: a function that is assigned to a method gets its `self`
class A { v = 2; m?(x: number): number; constructor() { this.m = function (x) { return x + this.v; }; } } print(new A().m!(3));

//@ constructor forward rest default
class P { v: string; constructor(a = 1, ...r: number[]) { this.v = `${a}:${r.size()}`; } } class Q extends P { constructor(...r: number[]) { super(...r); } } class R extends P {} print(new P().v, new Q(4, 5).v, new R(6, 7, 8).v, new Q().v);

//@ class static init order
const order: string[] = []; const note = (x: string) => { order.push(x); return x; }; class K { static a = note("a"); static { note("block"); } static b = `${K.a}${note("b")}`; inst = note("inst"); constructor() { note("ctor"); } static make() { return new K(); } } K.make(); print(order.join(), K.b);

//@ basic
//= fixed: a property initializer reads the variable around the class, not the constructor's
const name = "outer"; class D { tag = name; constructor(name: string) { print(name) } } print(new D("inner").tag)

//@ closure
//= fixed: a property initializer reads the variable around the class, not the constructor's
const y = 1; class D { x = () => y; constructor(y: number) { y++; print(y); } } print(new D(50).x());

//@ pre super local
//= fixed: a property initializer reads the variable around the class, not the constructor's
const y = 1; class B { constructor(v: number) { print("b", v) } } class D extends B { x = y; constructor() { const y = 7; super(y); print(y, this.x); } } new D();

//@ param property
//= fixed: a property initializer reads the variable around the class, not the constructor's
const name = "outer"; class D { tag = name; constructor(readonly name: string, private n = name) { print(name, this.name, this.n) } } print(new D("inner").tag)

//@ destructured
//= fixed: a property initializer reads the variable around the class, not the constructor's
const a = 1, b = 2, c = 3; class D { t = [a, b, c]; constructor({ a, b: [b] }: { a: string, b: string[] }, ...c: number[]) { print(a, b, c.size()) } } print(new D({ a: "x", b: ["y"] }, 1, 2).t.join(","));

//@ default
//= fixed: a property initializer reads the variable around the class, not the constructor's
const a = 1; class D { t = a; constructor(a = 5, b = a + 1) { print(a, b) } } print(new D().t, new D(9, 9).t);

//@ no collision inner
const f = 1; class D { t = (f: number) => f; u = { f: 3 }; constructor(f: number) { print(f) } } print(new D(4).t(6), new D(5).u.f);

//@ shorthand
//= fixed: a property initializer reads the variable around the class, not the constructor's
const f = 1; class D { u = { f }; constructor(f: number) { print(f) } } print(new D(5).u.f);

//@ computed name
//= fixed: a property initializer reads the variable around the class, not the constructor's
const key = "k"; class D { [key] = 1; constructor(key: string) { print(key) } } print(new D("z").k);

//@ pre super function
//= fixed: a property initializer reads the variable around the class, not the constructor's
const make = () => "outer"; class B { constructor(v: string) { print(v) } } class D extends B { x = make(); constructor() { super(make()); function make() { return "inner" } print(this.x, make()); } } new D();

//@ hoisted later var
//= own: a property initializer reads the variable around the class, not the constructor's
//> none
//> outer inner inner
const v = "outer"; class B { constructor(v: string) { print(v) } } class D extends B { x = v; constructor() { super(make()); const v = "inner" as string | undefined; function make() { return v === undefined ? "none" : v } print(this.x, v, make()); } } new D();

//@ after super same name
const v = "outer"; class B { } class D extends B { x = v; constructor() { super(); const v = "inner"; print(this.x, v); } } new D();

//@ no super same name
const v = "outer"; class D { x = v; constructor() { const v = "inner"; print(this.x, v); } } new D();

//@ nested classes
//= fixed: a property initializer reads the variable around the class, not the constructor's
const v = "outer"; class D { inner = class { y = v; constructor(v: string) { print("in", v) } }; constructor(v: string) { print(v) } } print(new (new D("a").inner)("b").y);

//@ function used
//= fixed: a property initializer reads the variable around the class, not the constructor's
function v() { return "outer" } class D { x = v(); constructor(v: string) { print(this.x, v); } } new D("p");

//@ class expression self
//= fixed: a property initializer reads the variable around the class, not the constructor's
const D = class Foo { static c = 5; x = Foo.c; constructor(Foo: number) { print(this.x, Foo) } }; new D(3);

//@ member uses class name param
//= fixed: a property initializer reads the variable around the class, not the constructor's
class Foo { static c = 5; x = Foo.c; constructor(Foo: number) { print(this.x, Foo) } } new Foo(3);

//@ param closure in ctor
//= fixed: a property initializer reads the variable around the class, not the constructor's
const n = 1; class D { x = n; get2: () => number; constructor(n: number) { this.get2 = () => n; n += 1; } } const d = new D(3); print(d.x, d.get2());

//@ rest
//= fixed: a property initializer reads the variable around the class, not the constructor's
const r = [9]; class D { x = r; constructor(...r: number[]) { print(r.size()) } } print(new D(1, 2).x.size());

//@ import-like generics
//= fixed: a property initializer reads the variable around the class, not the constructor's
const t = 1; class D<T> { x = t as unknown as T; constructor(t: T) { print(t as unknown as string) } } print(new D("s").x);

//@ static field
//= fixed: a function is written before the first statement that may call it
class A { static x = make(); m() { return make() } }
function make() { return 1 }
print(A.x, new A().m());

//@ captures class and enum
//= own: a function is written before the first statement that may call it
//> start
//> 0
//> start
start();
class Foo { x = 5 }
enum E { A, B }
let count = 0;
print(count);
function start() { task.spawn(() => { }); print("start"); if (count === 5) { print(new Foo().x, E.A) } }
start();

//@ class instance
//= fixed: a function is written before the first statement that may call it
class A { m() { return helper() } }
const SCALE = 3;
const x = new A();
print(x.m());
function helper() { return SCALE }

//@ super constructor
//= fixed: a function is written before the first statement that may call it
class Base { constructor(readonly v: number) { print("base", v) } }
class D extends Base { w = 3; constructor() { super(make(2)); print(this.w, after()); function make(n: number) { return n * after() } function after() { return 7 } } }
print(new D().v);

//@ constructor
//= fixed: a function is written before the first statement that may call it
class D { w = 3; constructor(x: number) { this.w = twice(); function twice() { return x * 2 } } }
print(new D(4).w);

//@ template and property
//= fixed: a function is written before the first statement that may call it
class S { toString() { return name() } }
const s = `${new S()}`;
print(s);
function name() { return "nm" }

//@ decorator
//= fixed: a function is written before the first statement that may call it
@reg
class A { m() { return helper() } }
function reg(c: new () => A) { print(new c().m()) }
function helper() { return "h" }

//@ hoisted class with extends
//= own: a function is written before the first statement that may call it
//> true p
const o = build();
class P { n = "p" }
class Q extends P { }
print(o === undefined, build()?.n);
function build(): P | undefined { return Q !== undefined ? new Q() : undefined }

//@ basic 2
class V { constructor(readonly x: number, readonly y: number) {} add(o: V) { return new V(this.x + o.x, this.y + o.y) } toString() { return `${this.x},${this.y}` } } print(tostring(new V(1, 2).add(new V(3, 4))));

//@ fields
class E { hp = 100; name: string; tags: string[] = []; alive?: boolean; constructor(name: string, public speed = 5, ...rest: string[]) { this.name = name; if (rest.size() > 0) { this.alive = true; } for (const r of rest) this.tags.push(r); } } const e = new E("a", undefined, "x", "y"); print(e.hp, e.name, e.speed, e.tags.size(), e.alive); print(new E("b", 7).speed);

//@ derived
class A { a = 1; b = 2; constructor(public c: number) { print("A", c); } who() { return "A" } } class B extends A { d = 4; who() { return "B" + super.who() } } class C extends B { e = 5; constructor() { super(9); this.e = this.c } } const c = new C(); print(c.a, c.b, c.c, c.d, c.e, c.who(), new B(3).c);

//@ iteration skips nil
class A { a?: number; b = 1; c?: number; d = undefined as number | undefined; constructor(set: boolean) { if (set) { this.a = 1; this.c = 2; } } } let n = 0; for (const [k, v] of pairs(new A(false) as unknown as Record<string, unknown>)) { n++; } print(n);

//@ returning constructor
class S { static made?: S; v = 1; constructor(x: number) { if (S.made) return S.made; S.made = this; this.v = x; } } print(new S(5).v, new S(6).v);

//@ bare return
class S { v = 1; constructor(x: number) { if (x > 1) return; this.v = x; } } print(new S(5).v, new S(0).v);

//@ return in closure
class S { f: () => number; constructor(x: number) { this.f = () => { return x; }; } } print(new S(5).f());

//@ param named as class
class Foo { v: number; constructor(Foo: number) { this.v = Foo; } } print(new Foo(3).v);

//@ abstract
abstract class Base { x = 1; abstract f(): number; g() { return this.f() + this.x } } class D extends Base { f() { return 5 } } print(new D().g());
abstract class Base2 { constructor(protected k: string) {} } class D2 extends Base2 { j = this.k } print(new D2("k").j);

//@ static
class S { static count = 0; static list = [1, 2]; static make() { S.count++; return new S() } static { S.count = 10; } } S.make(); print(S.count, S.list.size());

//@ static prereqs
const o: { a?: number } = {}; class S { static v = o.a ?? 3; static w = (o.a = 4); } print(S.v, S.w, o.a);

//@ class expression
const K = class { v = 1; constructor(public z: string) {} }; print(new K("q").z); const K2 = class Named { static s = 1; self() { return Named.s } }; print(new K2().self()); function mix() { return class { m = 3 } } print(new (mix())().m);

//@ hoisted
const mk = () => new Later(1); class Later { constructor(public q: number) {} } print(mk().q);

//@ destructured params
class P { s: number; constructor({ a, b }: { a: number, b: number }, [c, d]: [number, number], e = 1) { this.s = a + b + c + d + e } } print(new P({ a: 1, b: 2 }, [3, 4]).s, new P({ a: 1, b: 2 }, [3, 4], 5).s);

//@ local class scope
function f(n: number) { class L { v = n; } return new L().v } print(f(3)); for (const i of [1, 2]) { class Q { r = i } print(new Q().r); }

//@ getter names
class W { "a b" = 1; c = 2; d = 3; "end" = 4; } const w = new W(); print(w["a b"], w.c, w.d, w.end);

//@ generic instance
class Box<T> { constructor(private value: T, private n = 0, private m = 0) {} get2() { this.n++; return this.value } } print(new Box("s").get2(), new Box(4).get2());

//@ overloads
class O { a: string; constructor(a: string); constructor(a: number, b: string); constructor(a: string | number, b?: string) { this.a = `${a}${b ?? ""}` } } print(new O("x").a, new O(1, "y").a);

//@ super access in field
class A { v() { return 1 } } class B extends A { f = () => super.v() + 1; } print(new B().f());

//@ closure captures class
class N { static depth = 0; child?: N; constructor(d: number) { N.depth = math.max(N.depth, d); if (d < 3) this.child = new N(d + 1); } } new N(0); print(N.depth);

//@ method named new field
class F { readonly kind = "f"; a = 1; b = 2; static create(this: void) { return new F() } } print(F.create().kind);

//@ class in body
const n = [2][0]; const cs: (() => { v: number; m(): number })[] = []; for (let i = 0; i < n; i++) { class C { v = i; m() { return i } } cs.push(() => new C()); } for (const c of cs) print(c().v, c().m());

//@ static uses hoisted fn and self
//= fixed: a function is written before the first statement that may call it
class A { static list = [mk(1), mk(2)]; static total = A.list.size(); static helper = () => A.total; id = A.helper(); } function mk(n: number) { return n * 2 } print(A.list.join(","), new A().id);

//@ class recursion
class Node2 { children: Node2[] = []; depth: number; parent?: Node2; constructor(d: number) { this.depth = d; if (d > 0) { for (let i = 0; i < d; i++) { const c = new Node2(d - 1); c.parent = this; this.children.push(c); } } } count(): number { return 1 + this.children.reduce((a, c) => a + c.count(), 0) } } print(new Node2(3).count());

//@ super method and fields override
class A { a = 1; b = 2; c = 3; get2() { return this.a } } class B extends A { a = 10; get2() { return super.get2() + this.b } } print(new B().get2());

//@ accessor-like static self in ctor default
class Q { static def = 7; constructor(readonly n = Q.def, readonly m = n + 1, readonly k = m + 1) {} } print(new Q().k, new Q(1).k, new Q(1, 5).k);

//@ event handler style
class Signal { h: ((n: number) => void)[] = []; connect(f: (n: number) => void) { this.h.push(f) } fire(n: number) { for (const f of this.h) f(n) } } const sig = new Signal(); sig.connect(onFire); sig.connect((n) => onOther(n)); sig.fire(3); function onFire(n: number) { print("fire", n, state.x) } function onOther(n: number) { state.x += n; print("other", state.x) } const state = { x: 1 }; sig.fire(4);

//@ generics overloaded method in class + early
//= fixed: a function is written before the first statement that may call it
class A { run(cb: () => void) { cb(); return this } } new A().run(first).run(() => second("x")); function first() { print("first") } function second(s: string) { print("second", s) }

//@ super in branches
//= fixed: properties are set after `super(…)`, wherever it stands
const base = 3; const kind = "outer";
class W { constructor(public base: number) {} }
class S extends W { a = kind; b = base; constructor(kind: string) { const base = kind.size(); print("before", kind, base); if (base > 2) super(base); else super(0); print(kind, base, this.a, this.b, this.base); } }
new S("abc"); new S("a");

//@ super in try
//= fixed: properties are set after `super(…)`, wherever it stands
class W { constructor(public n: number) { if (n > 5) throw "big"; } }
class S extends W { d = this.n + 1; constructor(n: number) { try { super(n); } catch (e) { super(1); } print(this.d); } }
new S(2); new S(9);

//@ super in switch
//= fixed: properties are set after `super(…)`, wherever it stands
class W { constructor(public n: number) {} }
class S extends W { d = this.n + 1; f = () => this.d; constructor(n: "a" | "b") { switch (n) { case "a": super(1); break; default: super(2); } print(this.d, this.f()); } }
new S("a"); new S("b");

//@ super of a class in a constructor
//= fixed: properties are set after `super(…)`, wherever it stands
class W { constructor(public n: number) {} }
class S extends W { d = this.n + 1; constructor(n: number) { class I extends W { q = this.n * 2; constructor() { super(n); print(this.q); } } const i = new I(); if (n > 1) super(i.q); else super(0); print(this.d); } }
new S(2); new S(-9);
class A extends W { x = 1; constructor() { const C = class extends W { z = this.n; constructor() { { super(8); } } }; super(new C().z); print(this.n, this.x); } } new A();

//@ super as a value
//= fixed: properties are set after `super(…)`, wherever it stands
class W { constructor(public n: number) {} }
class S extends W { d = this.n + 1; constructor(n: number) { const me = n > 1 ? super(n) : super(-n); print(this.d, (me as unknown) === this); } }
new S(2); new S(-9);

//@ super with a rest
//= fixed: properties are set after `super(…)`, wherever it stands
class W { l: number[]; constructor(...n: number[]) { this.l = n; } }
class S extends W { c = this.l.size(); constructor(...n: number[]) { if (n.size() > 1) super(...n); else super(0, 7); print(this.c); } } new S(2); new S(1, 2, 3, 4);

//@ super in a branch that returns
//= fixed: the properties of a class are set after `super(…)`, wherever it stands
class A { constructor(public b: number) {} }
class B extends A { twice = this.b * 2; constructor(q: boolean) { if (q) { super(1); return; } super(2); print("rest", this.twice); } }
print(new B(true).twice, new B(false).twice);
const kind = "outer";
class C extends A { c = kind + this.b; constructor(kind: string) { const n = kind.size(); if (n > 3) { super(n); return; } super(-n); print(kind, this.c); } }
print(new C("long").c, new C("abc").c);

//@ private methods without this
class Grid { private cells=new Map<number,string>(); private keyOf(x:number,z:number){return this.rowOf(z)+x} private rowOf(z:number){return z*Grid.W} static W=100; set(x:number,z:number,v:string){this.cells.set(this.keyOf(x,z),v)} get(x:number,z:number){return this.cells.get(this.keyOf(x,z))} } const g=new Grid(); g.set(1,2,"a"); print(g.get(1,2),g.get(2,1));

//@ private methods without this: static, generic, overloaded, recursive
class A<T extends defined>{ private static half(n:number){return n/2} static Q=A.half(10); static { print(A.half(3),this.half(5)) } private pick(l:T[],i=0){return l[i]} private count(a:string):number; private count(...a:string[]):number; private count(...a:string[]){return a.size()} private fact(n:number):number{return n<2?1:n*this.fact(n-1)} first=this.pick([]); run(l:T[]){return [this.pick(l),this.count("a","b"),this.fact(4),["x","y"].map(t=>this.count(t)).size(),A.half(this.fact(3))] as const} } print(A.Q,new A<string>().first,...new A<string>().run(["q","r"]));

//@ private methods without this: names around them
const wide=(n:number)=>n*100; class A{ private wide(n:number){return n*2+wide(1)} private deep(n:number){return n+1} private print(t:string){return `<${t}>`} private _under(n:number){const under=n*3;return under} run(){const deep=this.deep(1);const again=this.deep(deep);return [this.wide(1),deep,again,this.print("a"),this._under(2)]} low(wide:number){return this.wide(wide)} } class B{ private deep(n:number){return n+10} run(){return this.deep(1)} } print(new A().run().join(","),new A().low(5),new B().run(),wide(1));

//@ private methods without this that are read by name
const INDIRECT="viaConst"; class A{ private viaBrackets(n:number){return n+1} private viaConst(n:number){return n+2} private viaIn(n:number){return n+3} run(){return this.viaBrackets(1)+this.viaConst(1)+this.viaIn(1)} } const a=new A(); print(a.run(),a["viaBrackets"](1),a[INDIRECT](1),"viaIn" in a);

//@ private methods without this that are called by a name made at run time
class A{ private onOpen(){return "open"} private onShut(){return "shut"} first(){return this.onOpen()+this.onShut()} call(name:string){return (this as unknown as Record<string,()=>string>)[`on${name}`]()} } print(new A().first(),new A().call("Open"),new A().call("Shut"));

//@ private methods that another module reads by name
import {A} from "./other"; const a=new A(); print(a.run(),a["readOutside"](7));
//@@ other
export class A{ private readOutside(n:number){return n+1} private readInside(n:number){return n+2} run(){return this.readOutside(1)+this.readInside(1)} }

//@ private methods that another module gives a type
import {A} from "./other"; interface Inside{ behindInterface:(n:number)=>number } const a=new A(); (a as unknown as {behindLiteral:(n:number)=>number}).behindLiteral=()=>50; print(a.run()); (a as unknown as Inside).behindInterface=()=>70; print(a.run());
//@@ other
export class A{ private behindLiteral(n:number){return n+1} private behindInterface(n:number){return n+2} run(){return this.behindLiteral(1)+this.behindInterface(1)} }

//@ a private method that a helper of another module looks for
import { start } from "./start"; class Shop { private onTick() { print("tick"); } refresh() { this.onTick(); } } start(new Shop()); print("end");
//@@ start
interface HasTick { onTick(): void } const ticks = (o: object): o is HasTick => (o as Partial<HasTick>).onTick !== undefined; export function start(o: object) { if (ticks(o)) o.onTick(); }

//@ a private method that a spy replaces
import { Shop } from "./shop"; function spyOn(target: object, name: string) { const spy = { calls: 0 }; (target as Record<string, unknown>)[name] = () => { spy.calls++; return 1; }; return spy; } const shop = new Shop(); const spy = spyOn(shop, "priceOf"); print(shop.total(10), spy.calls);
//@@ shop
export class Shop { private priceOf(n: number) { return n * 2; } total(n: number) { return this.priceOf(n); } }

//@ private methods read with a key from an object, a list and a static property
import { Grid } from "./grid"; const METHODS = { key: "fromObject" } as const; class Keys { static readonly RUN = "fromStatic"; } type M = "run" | "fromType"; const call = (g: Grid, m: M) => g[m](1); const g = new Grid(); print(g[METHODS.key](1), g[Keys.RUN](1), call(g, "fromType")); for (const m of ["run", "fromList"] as const) print(g[m](1));
//@@ grid
export class Grid { private fromObject(n: number) { return n + 1; } private fromStatic(n: number) { return n + 2; } private fromType(n: number) { return n + 3; } private fromList(n: number) { return n + 4; } run(n: number) { return this.fromObject(n) + this.fromStatic(n) + this.fromType(n) + this.fromList(n); } }

//@ a subclass of an imported constant with a type of its own replaces a private method
import { Base } from "./base"; import * as lib from "./base"; class Loud extends Base { protected text() { return "loud"; } } class Mid extends lib.Base {} class Far extends Mid { protected text = () => "far"; } print(new Loud().say(), new Mid().say(), new Far().say());
//@@ base
class Quiet { private text() { return "quiet"; } say() { return this.text(); } } export const Base: new () => { say(): string } = Quiet;

//@ private methods without this: order of arguments
class A{ n=0; private join(a:number,b:number,...c:number[]){return `${a} ${b} ${c.size()}`} inc(){return ++this.n} run(){return [this.join(this.inc(),this.n++,this.inc()),this.join(this.n,[1,2].map(x=>x+this.inc())[1]),this.join(1,2,...[3,4])]} } print(new A().run().join("; "));

//@ private methods that call each other
class A{ private even(n:number):boolean{return n===0||this.odd(n-1)} private odd(n:number):boolean{return n!==0&&this.even(n-1)} private both(n:number){return this.even(n)!==this.odd(n)} run(){return [this.even(3),this.odd(3),this.both(3)]} } print(...new A().run());

//@ fields in the table of new
class A{ l:number[]=[]; m=new Map<string,number>([["k",1]]); d={a:1,b:[1,2]}; e?:string; constructor(readonly n:number,public o=n+1,p?:number){} size(){return this.l.size()+this.m.size()+this.d.b.size()+this.n+this.o} } print(new A(1).size(),new A(1,5).size(),new A(2).e===undefined); class E{ m(){return 1} } print(new E().m());

//@ fields in the table of new: order of effects
let n=0; const t=(s:string)=>{print(s,++n);return n}; class A{ a=t("a"); b=[t("b1"),t("b2")]; c; constructor(readonly p:number){ this.c=t("c")+p } } const a=new A(t("p")); print(a.a,a.b.join(),a.c); const fail=():number=>{throw "x"}; class B{ a=t("before"); b=fail(); c=t("never") } try{new B()}catch{print("caught",n)}

//@ fields in the table of new: constructors that others call
import {O} from "./other"; class A{ l=[1]; constructor(readonly x:number){} } class B extends A{ y=this.x+this.l.size() } class C extends O{ z=this.w*2 } class S{ constructor(readonly x:number){} static me(){return this} } class T extends S.me(){ q=1 } const V=class{ constructor(readonly x:number){} }; class W extends V{} function mix<K extends new(x:number)=>object>(k:K){return k} class M{ constructor(readonly x:number){} } const N=mix(M); class P extends N{} print(new B(1).y,new C(4).z,new T(5).x,new W(6).x,new P(7).x,new A(8).x);
//@@ other
export class O{ l:number[]=[]; constructor(readonly w:number){} }

//@ fields in the table of new: constructors that do more
class A{ a=1; b=this.a+1; f=()=>this.a } class B{ x; constructor(v:number){ v*=2; this.x=v } } class C{ constructor(public h:number){ this.h=math.max(h,0) } } class D{ static all:D[]=[]; v=2; constructor(){ D.all.push(this) } } class E{ v=1; constructor(s:boolean){ if(s)return; this.v=2 } } class F{ g=1; constructor(readonly F:number){} } class G{ v=1; w=2; constructor(){ this.init() } init(){ this.v+=this.w } } const a=new A(); a.a=9; print(a.b,a.f(),new B(4).x,new C(-1).h,new D().v+D.all.size(),new E(true).v,new E(false).v,new F(3).F,new G().v);

//@ the constructor in new
class Q{ l:number[]=[]; n=0; s; constructor(a:number,b=2){ for(const i of [a,b])this.l.push(i); this.n=this.l.size(); this.s=this.sum() } sum(){return this.l.reduce((x,y)=>x+y,0)} } print(new Q(1).s,new Q(1,5).s,new Q(3).n); class C{ f; g=()=>this.n; n=3; constructor(v:number){ this.f=()=>{ if(v>2)return this.n+v; return 0 }; v++ } } const c=new C(2); c.n=5; print(c.f(),c.g()); class T{ a=1; b=this.a; constructor(f:()=>number){ try{this.a=f()}catch{this.a=-1}finally{this.b++} } } const t=new T(()=>{throw "x"}); print(t.a,t.b,new T(()=>7).a);

//@ the constructor in new: returns and errors
class Q{ a=1; b=this.a; constructor(v:number){ if(v>2)return; this.a=v } } print(new Q(2).a,new Q(5).a); class E{ a=1; b=this.a; constructor(v:number){ if(v>2)throw "big"; this.a=v } } print(new E(0).a); try{new E(5)}catch{print("caught")} class L{ static last?:L; a=1; constructor(reuse:boolean){ if(reuse&&L.last)return L.last; L.last=this } } const l=new L(false); print(new L(true)===l,new L(false)===l);

//@ super by the name of the base class
import {O} from "./other"; import * as ns from "./other"; class A{ constructor(readonly x=1){} m(){return this.x} static s(){return "s"} } class B extends A{ m(){return super.m()+1} n(){return [1,2].map(()=>super.m()).join(",")} static s(){return super.s()+"b"} } class P extends A{ constructor(A:number){super(A)} m(){return super.m()*2} } class L extends A{ m(){const A=5;return super.m()+A} } class I extends O{ m(){return super.m()+1} } class N extends ns.O{ m(){return super.m()+2} } let V:typeof A=A; class W extends V{ m(){return super.m()+3} } V=B; const K=B; class X extends K{ m(){return super["m"]()+4} } print(new B(3).m(),new B(3).n(),B.s(),new P(4).m(),new L(1).m(),new I().m(),new N().m(),new W().m(),new V().m(),new X().m());
//@@ other
export class O{ m(){return 100} }

//@ super by the name of the base class: classes in classes
class A{ m(){return 1} } class P{ m(){return 100} } class B extends A{ m(){ class In extends P{ k=super.m(); m(){return super.m()+1} } const E=class extends P{ m(){return super.m()+2} }; return super.m()+new In().m()+new In().k+new E().m() } } print(new B().m()); abstract class S<T>{ constructor(protected v:T){} m():T{return this.v} } class D extends S<number>{ m(){return super.m()*2} } print(new D(4).m());

//@ private helpers in callbacks that stand in their loop
interface Item { id: string; count: number; at: { x: number; y: number } }
class Grid {
	readonly cells = new Map<string, Item[]>();
	private keyOf(x: number, y: number) { return `${math.floor(x / 10)}:${math.floor(y / 10)}`; }
	private isGood({ id, count }: Item) { return id !== "" && count > 0; }
	private sum(...values: number[]) { return values.reduce((a, b) => a + b, 0); }
	private forward(...values: number[]) { return this.sum(...values); }
	private static weight({ count, at: { x, y } }: Item) { return count * (x + y); }
	add(items: readonly Item[]) {
		items.forEach((item) => {
			if (!this.isGood(item)) return;
			const key = this.keyOf(item.at.x, item.at.y);
			const list = this.cells.get(key) ?? [];
			list.push(item);
			this.cells.set(key, list);
		});
		return items.filter((item) => this.isGood(item)).map(({ id, at: { x, y } }) => `${id}@${this.keyOf(x, y)}`);
	}
	total(items: readonly Item[]) { return items.reduce((sum, item) => this.forward(sum, item.count, Grid.weight(item)), 0); }
	keys(items: readonly Item[]) { return new Set(items.map((item) => this.keyOf(item.at.x, item.at.y))); }
	byKey(items: readonly Item[]) { return new Map(items.map((item) => [this.keyOf(item.at.x, item.at.y), this.forward(item.count, 1)])); }
}
const items: Item[] = [{ id: "a", count: 1, at: { x: 1, y: 2 } }, { id: "", count: 5, at: { x: 15, y: 2 } }, { id: "c", count: 2, at: { x: 25, y: 31 } }];
const g = new Grid();
print(g.add(items).join(), g.total(items), g.keys(items).size(), g.keys(items).has("2:3"), g.byKey(items).get("1:0"));
print(g.cells.size());

//@ private helpers that add to the list
//= fixed: list methods visit what the list had at the start
class Queue {
	constructor(readonly items: number[]) {}
	private also(items: number[], x: number) { if (items.size() < 9) items.push(x + 10); return x * 2; }
	private check(x: number) { return x > 1; }
	run() { return this.items.map((x) => this.also(this.items, x)).join(); }
	some() { return this.items.filter((x) => this.check(x)).size(); }
}
const q = new Queue([1, 2, 3]);
print(q.run(), q.items.size(), q.some());

//@ constructors with a rest that they pass on
class Base { n: number; constructor(...values: number[]) { this.n = values.size(); } }
const count = (...v: number[]) => v.size();
class One { total = 0; n; constructor(readonly name: string, ...values: number[]) { this.n = count(...values); this.total += this.n; } }
class Two { total = 0; n; constructor(...values: number[]) { this.n = count(...values); values.forEach((v) => (this.total += v)); } }
class Three extends Base { m = this.n + 1; constructor(...values: number[]) { super(...values); } }
class Four { calls: number[] = []; constructor(listeners: Array<(...n: number[]) => number>, ...values: number[]) { listeners.forEach((l) => this.calls.push(l(...values))); } }
print(new One("a", 1, 2, 3).total, new Two(4, 5).total, new Two(1).n, new Three(1, 2).m, new Four([count, (a, b) => a * b], 3, 4).calls.join());

//@ a subclass of a class with another type replaces a private method
class A { private step(n: number) { return n + 1; } run() { return this.step(1); } }
const Hidden = A as unknown as new () => { run(): number };
class B extends Hidden { step(n: number) { return n + 100; } }
class C extends (A as unknown as new () => { run(): number }) { step(n: number) { return n + 200; } }
function mix(K: new () => { run(): number }) { return class extends K { step(n: number) { return n + 300; } }; }
print(new A().run(), new B().run(), new C().run(), new (mix(Hidden))().run());

//@ a subclass in another module of a class with another type replaces a private method
import { Hidden, A } from "./other";
import * as other from "./other";
class B extends Hidden { step(n: number) { return n + 100; } }
class C extends other.Hidden { step(n: number) { return n + 200; } }
print(new A().run(), new B().run(), new C().run());
//@@ other
export class A { private step(n: number) { return n + 1; } run() { return this.step(1); } }
export const Hidden = A as unknown as new () => { run(): number };

//@ native helpers
interface Body { position: { x: number }; speed: number }
class Sim {
	/** Moves one.
	 * @native */
	private step({ position, speed }: Body, dt: number) { return position.x + speed * dt; }
	/** @native */
	private static clamp(x: number) { return math.clamp(x, 0, 10); }
	/** @native */
	private total(...n: number[]) { return this.add(...n); }
	private add(...n: number[]) { let s = 0; for (const x of n) s += x; return s; }
	run(list: Body[]) { return list.map((b) => Sim.clamp(this.step(b, 2))).join() + this.total(1, 2); }
}
print(new Sim().run([{ position: { x: 1 }, speed: 2 }, { position: { x: 9 }, speed: 2 }]));
class P { x; /** @native */ constructor(x: number, readonly y = x * 2) { this.x = x; } }
class Q { x; l: number[] = []; /** @native */ constructor(x: number) { this.x = x; for (let i = 0; i < x; i++) this.l.push(i * x); } }
export class R { x; /** @native */ constructor(x: number) { this.x = x * 2; } }
export class T { x; l: number[] = []; /** @native */ constructor(x: number) { this.x = x; this.l.push(x); } }
print(new P(1).y, new Q(3).l.join(), new R(2).x, new T(2).l.join());
