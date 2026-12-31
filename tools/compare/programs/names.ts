//@ 1
//= allowed: names that Luau reserves or can't have are renamed
const nil2=1, end1=2, self=3; const o={self,nil2}; print(o.self,o.nil2,end1); function f(self:number){return self} print(f(8));

//@ 2
//= allowed: names that Luau reserves or can't have are renamed
class A{ m(self2:number){ const f=(self:number)=>self+this.v; return f(self2)} v=1 } print(new A().m(3));

//@ 3
//= allowed: names that Luau reserves or can't have are renamed
const print2=print; { const print=(x:string)=>print2("shadow",x); print("a") } const string=5; print(`${string}`, [1,2].join("-"), "abc".size());

//@ 4
//= allowed: names that Luau reserves or can't have are renamed
const table={x:1}; const math2=math.floor(2.5); print([1,2,3].join(","), math2, table.x);

//@ 5
//= allowed: names that Luau reserves or can't have are renamed
const table=1; const string="s"; const a=[1,2,3]; a.remove(0); print(a.join(","), string, table, "abc".sub(2));

//@ 6
//= allowed: names that Luau reserves or can't have are renamed
const tostring=1; const next=2; const error=3; const unpack=4; const setmetatable=5; const coroutine=6; print(`${"a"}`+1); class A{x=1} print(new A().x, tostring,next,error,unpack,setmetatable,coroutine);

//@ 7
const _exp=1; let i=0; const _original=9; const j=i++ + i++; print(_exp,_original,j);

//@ 8
//= allowed: names that Luau reserves or can't have are renamed
const script=1; print(script);

//@ 9
//= allowed: names that Luau reserves or can't have are renamed
const $a=1; print($a);

//@ 10
//= allowed: names that Luau reserves or can't have are renamed
const ünicode=1; print(ünicode);

//@ 11
//= allowed: names that Luau reserves or can't have are renamed
function f(math:number){ return math } print(f(1)); const g=(string:string)=>string.size(); print(g("ab"));

//@ 12
//= allowed: names that Luau reserves or can't have are renamed
const g=(table:number[])=>table.join(); print(g([1]));

//@ 13
//= allowed: names that Luau reserves or can't have are renamed
const g=({table}:{table:number[]})=>table.join(); print(g({table:[1]}));

//@ 14
//= allowed: names that Luau reserves or can't have are renamed
const continue_=1; const type=3; const typeof2=4; const o={continue:1,type:2}; print(o.continue,o.type); const {continue:cc}=o; print(cc);

//@ 15
//= allowed: names that Luau reserves or can't have are renamed
class table{ x=1 } print(new table().x);

//@ 16
//= allowed: names that Luau reserves or can't have are renamed
const f=(next:()=>void,type:string)=>{ next(); print(new Map([[1,2]]).isEmpty(), typeIs(type,"string")) }; f(()=>{},"q");

//@ 17
//= allowed: names that Luau reserves or can't have are renamed
const and=1; print(and);

//@ 18
//= allowed: names that Luau reserves or can't have are renamed
const {end:e,and:{not}}={end:1,and:{not:2}}; print(e);

//@ 19
//= allowed: names that Luau reserves or can't have are renamed
class A{ end(){return 1} static and=2; not=3; constructor(readonly until:number){} } print(new A(1).end(),A.and,new A(1).not);

//@ 20
//= allowed: names that Luau reserves or can't have are renamed
for(const [error] of [[1]]) print(error);

//@ 21
//= allowed: names that Luau reserves or can't have are renamed
for(const {error} of [{error:1}]) print(error);

//@ 22
for(let error=0;error<1;error++) print(error);

//@ 23
//= allowed: names that Luau reserves or can't have are renamed
class A{ constructor(readonly error:number){} } print(new A(1).error);

//@ 24
const m=new Map([[1,2]]); for(const [next,error] of m) print(next,error);

//@ 25
//= allowed: names that Luau reserves or can't have are renamed
const f=()=>{ let error; error=1; print(error) }; f();

//@ 26
//= allowed: names that Luau reserves or can't have are renamed
for(const [next,end] of new Map([[1,2]])) print(next);

//@ 27
//= fixed: names that Luau reserves or can't have are renamed
for(const [table] of new Map([[1,2]])) print([table].join());

//@ 28
//= fixed: names that Luau reserves or can't have are renamed
for(let table=0;table<1;table++) print([1].join());

//@ 29
//= allowed: names that Luau reserves or can't have are renamed
for(let end=0;end<1;end++) print(1);

//@ 30
//= allowed: names that Luau reserves or can't have are renamed
for(const end of [1]) print(1);

//@ 31
//= allowed: names that Luau reserves or can't have are renamed
for(let end=0,b=1;end<b;end++) print(1);

//@ 32
const s=new Set<string>(["n0"]); let c=0; for(const x of s){ c++; const n=tonumber2(x); if(n<50) s.add(`n${n+1}`) } print(c,s.size()); function tonumber2(x:string){ return x.size()*0+num[x] } declare const _z:number; const num:Record<string,number>={};

//@ rethrow
//= fixed: a thrown value arrives as it was, without a position for each time that it passes on
function f() { try { throw "a"; } catch (error) { throw error; } }
try { f(); } catch (e) { print(string.match(tostring(e), "a$")[0]); }

//@ keyword end
//= allowed: names that Luau reserves or can't have are renamed
try { throw "a"; } catch (end) { print(end !== undefined); }

//@ dollar
//= allowed: names that Luau reserves or can't have are renamed
try { throw "a"; } catch ($e) { print($e !== undefined); }

//@ for dollar
//= allowed: names that Luau reserves or can't have are renamed
for (let $i = 0; $i < 2; $i++) { print($i); }

//@ for table
//= fixed: names that Luau reserves or can't have are renamed
for (let table = 0; table < 2; table++) { const a = [1]; a.push(table); print(a.size()); }

//@ for dollar captured
//= allowed: names that Luau reserves or can't have are renamed
for (let $i = 0; $i < 2; $i++) { const f = () => $i; print(f()); }

//@ forof dollar
//= allowed: names that Luau reserves or can't have are renamed
for (const $x of [1, 2]) print($x);

//@ forof map pattern
//= allowed: names that Luau reserves or can't have are renamed
for (const [$k, end] of new Map([["a", 1]])) print($k, end);

//@ forof map reserved
//= fixed: names that Luau reserves or can't have are renamed
for (const [table, v] of new Map([["a", 1]])) { const l = [1]; l.push(v); print(table, l.size()); }

//@ forof array pattern
//= allowed: names that Luau reserves or can't have are renamed
for (const [$k] of [[1]]) print($k);

//@ forof object pattern
//= allowed: names that Luau reserves or can't have are renamed
for (const { end } of [{ end: 1 }]) print(end);

//@ forof generator
//= allowed: names that Luau reserves or can't have are renamed
function* g() { yield 1; } for (const $k of g()) print($k);

//@ range
//= allowed: names that Luau reserves or can't have are renamed
for (const $i of $range(1, 2)) print($i);

//@ catch pcall uses
try { throw "a"; } catch (string) { print(`${1}`.size(), tostring(string).size() > 0); }

//@ catch table
//= fixed: names that Luau reserves or can't have are renamed
try { throw "a"; } catch (table) { const l = [1]; l.push(2); print(l.size(), table !== undefined); }

//@ assign catch var
try { throw "a"; } catch (error) { error = 5; const o = { error }; print(o.error); const h = () => error; print(h()); }

//@ nested catch
//= fixed: names that Luau reserves or can't have are renamed
try { throw "a"; } catch (error) { const _error = 1; try { throw "b"; } catch (error) { print(tostring(error).sub(-1)[0], _error); } print(tostring(error).sub(-1)[0]); }

//@ catch pattern reserved
//= refused noAny
try { throw { error: 1 }; } catch ({ error }: any) { print(error); }

//@ param
//= allowed: names that Luau reserves or can't have are renamed
function q($a: number) { print($a); } q(1);

//@ let
//= allowed: names that Luau reserves or can't have are renamed
let end = 1; print(end);

//@ reserved name in a map loop that works in stock
for (const [type, n] of new Map([["a", 1]])) print(type, n);

//@ map next/string/table
//= fixed: names that Luau reserves or can't have are renamed
for (const [string, table] of new Map([["a", 1]])) { const l = ["x"]; l.push(string); print(l.size(), table, `${string}`); }

//@ opt for type
for (let type = 0; type < 3; type++) print(type);

//@ opt for next closure
const f: Array<() => number> = []; for (let next = 0; next < 3; next++) f.push(() => next); for (const g of f) print(g());

//@ opt for table with push
//= fixed: names that Luau reserves or can't have are renamed
const l: number[] = []; for (let table = 0; table < 3; table++) l.push(table); print(l.join(","));

//@ nonopt for type
//= allowed: names that Luau reserves or can't have are renamed
for (let type = 0; type < 3; type++) { if (type === 1) type = 2; print(type); }

//@ of type
//= allowed: names that Luau reserves or can't have are renamed
for (const type of [1]) print(type);

//@ map default
for (const [k, script = 1] of new Map<string, number>([["a", 1]])) print(k, script);

//@ map closure
const f: Array<() => string> = []; for (const [type] of new Map([["a", 1]])) f.push(() => type); print(f[0]());

//@ let map reassign
for (let [k, type] of new Map([["a", 1]])) { type += 1; print(k, type, { type }.type); }

//@ pairs
for (const [select, game] of pairs({ a: 1 })) print(select, game);

//@ nested same
for (const [type] of new Map([["a", 1]])) for (const [type] of new Map([["b", 1]])) print(type);

//@ opt nested same
for (let next = 0; next < 2; next++) { for (let next = 5; next < 7; next++) print(next); print(next); }

//@ const type
//= allowed: names that Luau reserves or can't have are renamed
const type = 1; print(type);

//@ keyword
//= allowed: names that Luau reserves or can't have are renamed
for (const [end, n] of new Map([["a", 1]])) print(end, n);

//@ user temp
const _type = 5; for (const [type] of new Map([["a", 1]])) print(_type, type);

//@ downwards
for (let self = 3; self > 0; self--) print(self);

//@ hoisted default
for (const [a, type = a] of new Map<string, string>([["a", "b"]])) print(a, type);

//@ nested pattern
//= allowed: names that Luau reserves or can't have are renamed
for (const [k, [type]] of new Map([["a", [1]]])) print(k, type);

//@ nested object
//= allowed: names that Luau reserves or can't have are renamed
for (const [k, { type }] of new Map([["a", { type: 1 }]])) print(k, type);

//@ iterable function tuple
for (const [error] of "a b".gmatch("%a")) print(error);

//@ range 2
//= allowed: names that Luau reserves or can't have are renamed
for (const type of $range(1, 2)) print(type);

//@ set
//= allowed: names that Luau reserves or can't have are renamed
for (const type of new Set([1])) print(type);

//@ default closure of later name
for (const [a = () => type, type] of new Map<any, any>([[1, 2]])) print(a, type);

//@ pattern over array of tuples
//= allowed: names that Luau reserves or can't have are renamed
for (const [type, n] of [["a", 1]] as Array<[string, number]>) print(type, n);

//@ fn closure in map nested in catch(error) nested
//= fixed: names that Luau reserves or can't have are renamed
const out: Array<() => string> = [];
for (const [error] of new Map([["a", 1]])) { try { throw { m: 1 }; } catch (error) { out.push(() => `${(error as { m: number }).m}`); } out.push(() => error); }
for (const o of out) print(o());

//@ default refers earlier reserved name
//= kept: a map can't hold `undefined`
for (const [script, game = `${script}!`] of new Map<string, string | undefined>([["a", undefined]])) print(script, game);

//@ downto with table use
//= fixed: names that Luau reserves or can't have are renamed
for (let string = 2; string >= 0; string--) print(`${string}`, "abc".upper());

//@ body function hoist uses name
for (let type = 0; type < 2; type++) { const g = () => type * 2; print(g()); }

//@ loop bound uses outer same-name-free
//= allowed: names that Luau reserves or can't have are renamed
const xs = [4, 5]; for (let select = 0; select < xs.size(); select++) print(xs[select]);

//@ throw in loop named error
//= fixed: a thrown value arrives as it was, without a position for each time that it passes on
for (const [error] of new Map([["a", 1]])) { try { throw { e: error }; } catch (e) { print((e as { e: string }).e); } }

//@ class in loop named super-ish setmetatable
//= fixed: names that Luau reserves or can't have are renamed
for (const [setmetatable] of new Map([["a", 1]])) { class Q { v = setmetatable; } print(new Q().v); }

//@ invalid name $ in map default
//= allowed: names that Luau reserves or can't have are renamed
for (const [$a, b] of new Map([["a", 1]])) print($a, b);

//@ async for with reserved
async function f() { let s = 0; for (let next = 0; next < 3; next++) { await Promise.resolve(1); s += next; } return s; } f().then(v => print(v));

//@ generator with map loop
function* g() { for (const [type, n] of new Map([["a", 1]])) { yield type; yield n; } } for (const x of g()) print(x);

//@ tonumber in loop
//= fixed: names that Luau reserves or can't have are renamed
const o: { [k in `${number}`]?: string } = {}; for (let tonumber = 0; tonumber < 2; tonumber++) print(tonumber, "abc"["1" as `${number}`]);

//@ rethrow in closure
//= fixed: names that Luau reserves or can't have are renamed
const f = () => { try { throw "a"; } catch (error) { const g = () => { throw error; }; g(); } };
try { f(); } catch (e) { print(e); }

//@ nested catch same name, both read
//= fixed: names that Luau reserves or can't have are renamed
try { throw "a"; } catch (error) { try { throw "b"; } catch (error) { print(error); } print(error); }

//@ nested, inner function captures both
//= fixed: names that Luau reserves or can't have are renamed
let out: Array<() => unknown> = [];
try { throw "a"; } catch (error) { out.push(() => error); try { throw "b"; } catch (error) { out.push(() => error); } }
for (const o of out) print(o());

//@ inner block shadows with ordinary
try { throw "a"; } catch (error) { { const e2 = `${error}!`; print(e2); } }

//@ user temp names
const _error = 1, _error_1 = 2;
try { throw "a"; } catch (error) { const _error_2 = 3; print(error, _error, _error_1, _error_2); }

//@ user name declared later inside
try { throw "a"; } catch (error) { const f = () => { const _error = 5; return `${_error} ${error}`; }; print(f()); }

//@ finally reads outer
try { throw "o"; } catch (error) { try { print("t"); } finally { print(error); } }

//@ async
//= fixed: a thrown value arrives as it was, without a position for each time that it passes on
async function f() { try { await Promise.reject("x"); } catch (error) { return `${error}`; } return "no"; }
f().then(v => print(v));

//@ async rethrow
//= fixed: names that Luau reserves or can't have are renamed
async function f() { try { throw "x"; } catch (error) { throw `${error}y`; } }
f().catch(v => print(v));

//@ generator in catch
function* g() { try { throw "x"; } catch (error) { yield 1; } }
for (const x of g()) print(x);

//@ generator made inside catch
try { throw "x"; } catch (error) { const g = function* () { yield error; yield error; }; for (const x of g()) print(x); }

//@ class in catch, self
//= fixed: names that Luau reserves or can't have are renamed
try { throw "x"; } catch (self) { class A { v = self; m() { return self; } } const a = new A(); print(a.v, a.m()); }

//@ super
class B { hi() { return "hi"; } }
try { throw "x"; } catch (super_) { class A extends B { hi() { return `${super.hi()} ${super_}`; } } print(new A().hi()); }

//@ pcall name with nested try
try { throw "x"; } catch (pcall) { try { throw "y"; } catch (TS) { print(pcall, TS); } }

//@ script name
try { throw "x"; } catch (script) { print(script); }

//@ unpack
//= fixed: names that Luau reserves or can't have are renamed
try { throw "x"; } catch (unpack) { const a = [1, 2]; print(math.max(...a), unpack); }

//@ next
//= fixed: names that Luau reserves or can't have are renamed
try { throw "x"; } catch (next) { const m = new Map([["a", 1]]); print(m.isEmpty(), next); }

//@ math min
try { throw "x"; } catch (math) { print([3, 1].size(), math); }

//@ typeof error
try { throw "x"; } catch (typeOf) { print(typeOf); }

//@ typeof type narrow
//= fixed: names that Luau reserves or can't have are renamed
try { throw 3; } catch (type) { if (typeIs(type, "number")) print(type + 1); }

//@ assign & compound
//= fixed: names that Luau reserves or can't have are renamed
try { throw 3; } catch (error) { let n = error as number; error = n + 1; n += error as number; print(n, error); }

//@ reassign in nested func
try { throw 3; } catch (error) { const set = () => { error = 9; }; set(); print(error); }

//@ shorthand & spread
try { throw { a: 1 }; } catch (error) { const o = { error, ...(error as { a: number }) }; print(o.a, (o.error as { a: number }).a); }

//@ destructured names
//= refused noAny
try { throw { message: "m" }; } catch ({ message }: any) { print(message); }

//@ destructured reserved
//= refused noAny
try { throw { error: "m" }; } catch ({ error }: any) { print(error); }

//@ template and string methods
//= own: names that Luau reserves or can't have are renamed
//> [STRING "MAIN"]:3: ABC 1 a-b
try { throw "abc"; } catch (string) { print((string as string).upper(), "x".size(), "a,b".split(",").join("-")); }

//@ function hoisted inside catch
//= fixed: a function is written before the first statement that may call it
try { throw "a"; } catch (error) { print(h()); function h() { return error; } }

//@ loops in catch
//= fixed: names that Luau reserves or can't have are renamed
try { throw 3; } catch (error) { for (let i = 0; i < (error as number); i++) print(i, error); }

//@ return from catch
function f() { try { throw "a"; } catch (error) { return error; } finally { print("fin"); } }
print(f());

//@ break/continue in loops
//= fixed: a thrown value arrives as it was, without a position for each time that it passes on
for (const x of [1, 2, 3]) { try { if (x === 2) throw x; print(x); } catch (error) { print("e", error); continue; } finally { print("f"); } }

//@ export const from catch
export let last: unknown; try { throw "z"; } catch (error) { last = error; } print(last);

//@ exported named error function
export function run() { try { throw "z"; } catch (exports) { return exports; } }
print(run());

//@ namespace
namespace N { export let q: unknown; export function go() { try { throw "z"; } catch (error) { q = error; } } }
N.go(); print(N.q);

//@ default param closure
try { throw "z"; } catch (error) { const f = (x = error) => x; print(f(), f(1)); }

//@ unused
try { throw "z"; } catch (error) { print("ok"); }

//@ tostring
try { throw "z"; } catch (tostring) { print(`${1}${tostring}`, tostring); }

//@ setmetatable/class
//= fixed: names that Luau reserves or can't have are renamed
try { throw "z"; } catch (setmetatable) { class Q { x = 1; } print(new Q().x, setmetatable); }

//@ keyword nil/not/then/repeat
//= allowed: names that Luau reserves or can't have are renamed
try { throw 1; } catch (nil) { try { throw 2; } catch (then) { try { throw 3; } catch (repeat) { print(nil, then, repeat); } } }

//@ optional call on error
try { throw { f: () => 4 }; } catch (error) { print((error as { f?: () => number }).f?.()); }

//@ increment on let number
//= allowed: names that Luau reserves or can't have are renamed
try { throw 1; } catch (local) { let k = local as number; k++; print(k, local); }

//@ global error call elsewhere
//= own: a thrown value arrives as it was, without a position for each time that it passes on
//> 1
//> error: @: <runtime error>
try { throw 1; } catch (error) { print(error); }
print(pcall(() => error("glob"))[0]);

//@ loop in catch closure captured
//= fixed: a thrown value arrives as it was, without a position for each time that it passes on
const fs: Array<() => unknown> = [];
for (const v of [1, 2, 3]) { try { throw v; } catch (error) { fs.push(() => error); } }
for (const f of fs) print(f());

//@ catch with array destruct
//= refused noAny, noUnsupportedIteration
try { throw [1, 2]; } catch ([a, b]: any) { print(a, b); }

//@ print as name
try { throw 1; } catch (print) { }
print("ok");

//@ tuple in catch with table
//= fixed: names that Luau reserves or can't have are renamed
const t = (): LuaTuple<[number, unknown]> => { try { throw 1; } catch (table) { return $tuple(5, table); } };
print(...t());

//@ var named error inside function in catch body param
//= fixed: a thrown value arrives as it was, without a position for each time that it passes on
try { throw 2; } catch (error) { const o = { error: 3 }; print(o.error, error); }

//@ number key tonumber
//= fixed: a thrown value arrives as it was, without a position for each time that it passes on
const o: Record<number, string> = { 1: "a" };
for (const [k, v] of pairs(o)) { try { throw k; } catch (tonumber) { print(o[tonumber as number], v); } }

//@ outer captured, key unused
const _ = { double: (x: number) => x * 2 };
print([1, 2, 3].map((x) => _.double(x))[1]);

//@ outer param nested
const r = [10, 20].map((_) => [1, 2].map((x) => _ + x));
print(r[1][0], r[1][1]);

//@ filter
const _ = 2;
print([1, 2, 3].filter((x) => x > _).size());

//@ forEach
const _ = "k";
["a"].forEach((x) => print(x, _));

//@ some
const _ = 3;
print([1, 2, 3].some((x) => x === _), [1,3].every((x) => x === _), [1,3].find((x) => x === _), [1,3].findIndex((x) => x === _));

//@ k value name
print([10, 20].map((_k) => _k * 2)[1]);

//@ k and i
print([10, 20].map((_k, i) => i)[1]);

//@ i find
print([10, 20].find((_i) => _i === 20), [10, 20].findIndex((_i) => _i === 20));

//@ i find idx
print([10, 20].findIndex((_i, i) => i === 1));

//@ k filter
print([10, 20].filter((_k, i) => i === 1)[0]);

//@ k forEach
[10, 20].forEach((_k, i) => print(_k, i));

//@ k some/every
print([10, 20].some((_k, i) => i === 1), [10, 20].every((_k, i) => i < 2));

//@ k mapFiltered
print([10, 20].mapFiltered((_k, i) => i)[1]);

//@ k name i
print([10, 20].map((x, _k) => _k)[1]);

//@ k name i both
print([10, 20].map((_v, _k) => _v + _k)[1]);

//@ k, v swapped
print([10, 20].map((_k, _v) => _k + _v)[1]);

//@ temps as params
print([10, 20].map((_newValue) => _newValue + 1)[1], [10, 20].filter((_length) => _length > 10)[0], [10, 20].filter((_newValue) => _newValue > 10)[0], [10, 20].find((_result) => _result > 10), [10, 20].mapFiltered((_result) => _result > 10 ? _result : undefined)[0], [1].some((_result) => _result === 1));

//@ temps as body locals
print([10, 20].map((x) => { const _newValue = x; const _k = 5; return _newValue + _k; })[1]);

//@ temps as body locals filter
print([10, 20].filter((x) => { const _length = x; const _newValue = 5; return _length > _newValue; })[1]);

//@ temps as body locals find
print([10, 20].find((x) => { const _result = x; return _result > 10; }));

//@ temps as body locals findIndex
print([10, 20].findIndex((x) => { const _i = x; return _i > 10; }));

//@ temps as body locals map k
print([10, 20].map((x) => { const _k = x; return _k; })[1]);

//@ outer k
const _k = 7; const _newValue = 3; const _result = 9; const _length = 4;
print([10, 20].map((x) => x + _k + _newValue)[1], [10, 20].filter((x) => x > _length + _newValue)[1], [10, 20].find((x) => x > _result), [1, 9].findIndex((x) => x === _result), [1, 9].some((x) => x === _result));

//@ map k
new Map([["a", 1]]).forEach((_k) => print(_k));

//@ map k v
new Map([["a", 1]]).forEach((_k, _v) => print(_k, _v));

//@ map outer
const _ = "z";
new Map([["a", 1]]).forEach((v) => print(_, v));

//@ map key
new Map([["a", 1]]).forEach((v, _) => print(_, v));

//@ map value
new Map([["a", 1]]).forEach((_) => print(_));

//@ set 2
const _ = "z";
new Set(["a"]).forEach(() => print(_));

//@ zero params outer
const _ = 5;
print([1, 2].map(() => _)[1]);

//@ closure captures index
const fs = new Array<() => number>(); [5, 6].forEach((_x, i) => fs.push(() => i)); print(fs[0](), fs[1]());

//@ destructured k map with index
const rows: [string, number][] = [["a", 1], ["b", 2]]; print(rows.map(([_k, v], i) => v * 10 + i).join()); print(rows.map(([_k, v]) => v).join()); print(rows.filter(([_k, v]) => v > 1).size()); print(rows.findIndex(([_i, v]) => v === 2)); print(rows.mapFiltered(([_length, _k]) => _length + _k).join());

//@ body temps
const rows = [3, 4]; print(rows.filter((x) => { const _length = x * 2; const _k = 1; return _length + _k > 7; }).join()); print(rows.map((x, _k) => { const _newValue = x; return _newValue + _k; }).join());

//@ keys k i
print(["a", "b"].map((_k, i) => i).join());

//@ keys k foreach
["a", "b"].forEach((_k, i) => print(i));

//@ keys k some
print(["a", "b"].some((_k, i) => i === 1));

//@ mapfiltered result name
print([1, 2, 3].mapFiltered((_result) => (_result > 1 ? _result : undefined)).join());

//@ nested mapFiltered result
print([1, 2, 3].mapFiltered((x) => { const _result = x * 2; return _result > 2 ? _result : undefined; }).join());

//@ math.max spread
print(math.max(...[1, 5, 2].map((x) => x * 2)), math.min(0, ...[1].filter((x) => x > 5)));

//@ k shadow nested index
print([[1, 2], [3]].map((_v, _i) => _v.map((_k) => _k + _i)).map((x) => x.join("|")).join("/"));

//@ i in find
print([1, 2].find((_i) => _i === 2), [3, 4].find((_k, i) => i === 1), [3, 4].find((_i, i) => i === 1));

//@ k 1 no outer
print([1, 2].map((_k_1) => _k_1 * 3).join("|"));

//@ user outer k and param k
const _k = 5; print([1, 2].map((_k, i) => _k + i).join("|"), _k);

//@ for-of map names
const m = new Map<string, { a: number }>([["x", { a: 1 }]]); for (const [_v, { a }] of m) print(_v, a); for (const [_k, { a: _binding }] of m) print(_k, _binding); for (const [{ size: _s }, _v] of new Map<{ size: number }, number>([[{ size: 3 }, 4]])) print(_s, _v);

//@ for-of array names
for (const _v of [1, 2]) { const { x: _exp } = { x: _v }; print(_exp); } for (const { a: _binding } of [{ a: 1 }]) print(_binding);

//@ for loop copies names
//= fixed: a variable named like the loop's stays out of the counter
const fs: (() => number)[] = []; for (let _i = 0; _i < 3; _i++) { if (fs.size() > 50) throw "too long"; fs.push(() => _i); if (_i === 1) _i += 0; } for (let i = 0; i < 3; i++) { const _i = i * 2; fs.push(() => _i + i); i += 0; } print(fs.map((f) => f()).join("|"));

//@ $range names
for (const _i of $range(1, 2)) { [7].forEach((_k, i) => print(_i, _k, i)); }

//@ string iter names
for (const _c of "ab") print(_c); for (const [_k, v] of pairs({ a: 1 })) print(_k, v);

//@ generator names
function* g() { yield 1; yield 2; } for (const _result of g()) print(_result); for (const _v of g()) { [1].forEach((x) => print(x + _v)); }

//@ rest names
function f(..._args: number[]) { return _args.map((_v) => _v + _args.size()).join("|"); } print(f(1, 2));

//@ reduce names
print([1, 2, 3].reduce((_result, _i) => _result + _i), [1, 2, 3].reduce((_result, _v, _i) => _result + _v * _i, 0));

//@ sort names
print([3, 1, 2].sort((_a, _b) => _a < _b).join("|"));

//@ destructure params k obj
print([{ _k: 1, z: 2 }].map(({ _k, z }, i) => _k + z + i).join("|"), [{ _i: 1, z: 2 }].findIndex(({ _i, z }, i) => _i + z + i === 3), [{ _length: 4 }].filter(({ _length }) => _length > 1).size());

//@ default k
//= kept: a list can't hold `undefined`
print([1, undefined! as number].map((_k = 4, i) => _k + i).join("|"));

//@ class method param
class C { m(_: number, l: number[]) { return l.some((x) => x > _); } } print(new C().m(5, [1]));

//@ catch
//= fixed: a thrown value arrives as it was, without a position for each time that it passes on
try { throw 5; } catch (_) { print([1].some((x) => x === (_ as number)), [5].some((x) => x === _)); }

//@ tuple holes then
const [, _] = [1, 9]; print([1].every((x) => x < _), [1].map((x) => x + _).join());

//@ set spread of map keys
const m = new Map([["a", 1]]); const k: string[] = []; m.forEach((v, _k) => k.push(_k)); print(k.join()); const st = new Set([1, 2]); let n = 0; st.forEach((_v) => { n += _v; }); print(n, [...st].size(), [...m].size());

//@ native attr/this param self
//= allowed: names that Luau reserves or can't have are renamed
class V { k = 2; r(l: number[]) { return l.map((self) => self * this.k).join("|"); } } print(new V().r([1, 2]));

//@ find i with index
print([5, 6].find((_i, n) => n === 1));

//@ 196
const _ = 3; print([1, 3].find((x) => x === _));

//@ 197
[10].forEach((_) => { [1].forEach((x) => print(x + _)); });

//@ ctrl map
const _ = 3; print([1, 3].map((x) => x + _).join());

//@ real: for of
for (const _ of [5]) { [1].forEach((x) => print(x + _)); }

//@ unused placeholders outer
[10].forEach((_, i) => { [1].forEach((x) => print(x + i)); });

//@ 201
const rows: [string, number][] = [["a", 1], ["b", 2]]; print(rows.map((_k, i) => i * 40).join());

//@ 202
print([10, 20].findIndex((_i) => _i === 20));

//@ map foreach
new Map<string, number>([["a", 1]]).forEach((_k, v) => print(_k, v));

//@ map foreach v
new Map<string, number>([["a", 1]]).forEach((_v, _k) => print(_v, _k));

//@ v
print([10, 20].map((_v, _k) => _k * 2 + _v).join());

//@ 206
//= kept: the program asks for something that only Luau has
const l = setmetatable([1, 2], { __newindex: () => error('read only') }) as unknown as number[]; const c = [...l]; c[2] = 3; print(c.size());

//@ 207
//= kept: the program asks for something that only Luau has
const l = setmetatable([1, 2], { __metatable: 'locked' } as never) as unknown as number[]; const c = [...l]; print(c.size());

//@ 208
const l = [1, 2] as number[] & { tag?: string }; l.tag = 't'; const c = [...l] as typeof l; print(c.tag);

//@ R3d frozen
//= kept: the program asks for something that only Luau has
const l = table.freeze([1, 2]) as number[]; const c = [...l]; c.push(3); print(c.size());

//@ R3e iter
//= kept: the program asks for something that only Luau has
const l = setmetatable([1, 2], { __len: () => 2, __index: () => 5 } as never) as unknown as number[]; const c = [...l]; print(c[5]);

//@ nested unused outer key
const g = [[1, 2], [3, 4]]; let s = 0; g.forEach((row) => row.forEach((c) => (s += c))); g.forEach((row) => row.forEach((_c, j) => (s += j))); g.forEach((_r, i) => g.forEach((_c, j) => (s += i * j))); print(s);

//@ param equals global
//= allowed: names that Luau reserves or can't have are renamed
print([1, 2].map((table) => table + 1).join(), [1, 2].map((math) => math + 1).join(), [1, 2].filter((string) => string > 1).join(), [3].map((print) => print).join());

//@ param table used by body
//= allowed: names that Luau reserves or can't have are renamed
print([1, 2].map((table) => [3].map((x) => x + table).join()).join(";"), [1, 2].map((table) => [...[1, 2], table].size()).join());

//@ param luau keyword 2
//= allowed: names that Luau reserves or can't have are renamed
print([1, 2].map((end) => end).join());

//@ param luau keyword 3
//= allowed: names that Luau reserves or can't have are renamed
print([1, 2].map((local) => local).join());

//@ user var named like generated
const _exp = [5]; const _arg0 = 2; print([1, 2].map((x) => x + _arg0 + _exp[0]).join(), _exp.map((x) => x).join());

//@ user nested temp name between
const r = [1, 2].map((x) => { const _newValue_1 = x; const y = [3].map((z) => z + _newValue_1); return y[0]; }); print(r.join());

//@ user nested temp name shadow result
const r = [1, 2].filter((x) => { const _result = 5; return [x].some((z) => z + _result === 7); }); print(r.join());

//@ user temp name param nested
const r = [1, 2].map((_newValue) => [3].map((_newValue_1) => _newValue_1 + _newValue).join()); print(r.join());

//@ user length nested
const r = [1, 2].filter((_length) => [3].filter((_newValue) => _newValue > _length).size() > 0); print(r.join());

//@ key inside index name collision
const r = [4, 5].map((x, _i) => [7].find((y) => y + _i === 8)); print(r[0], r[1]);

//@ k second & inner
const r = [4, 5].map((x, _k) => [7, 8].map((y) => y + _k).join()); print(r.join());

//@ k second & inner index
const r = [4, 5].map((x, _k) => [7, 8].map((y, j) => y + _k + j).join()); print(r.join());

//@ k both
const r = [4, 5].filter((_v, _k) => [7, 8].some((y, j) => j === _k && _v > 4)); print(r.join());

//@ v outer closure
const _v = 3; print([1, 2].map((x) => x + _v).join(), [1, 2].forEach(() => print(_v)));

//@ i outer find
const _i = 1; print([1, 2].find((x) => x > _i), [1, 2].findIndex((x, i) => i === _i));

//@ random 227
//= kept: `%` of a negative number, and of infinity, is Luau's
const sum = (l: readonly number[]) => { let s = 0; for (const q of l) s = (s * 7 + q) % 100003; return s; };
const run = (f: (add: (n: number) => void) => void) => { let s = 0; f((n) => { s += n; }); return s; };
{ const x = 3; const _1 = 3; const r0 = sum([4, 4, 1].filter((_callback: number, _condition: number) => run((add) => { [1, 2, 8].forEach(() => { const _arg0 = [1, 7, 3].reduce((_length: number, _result_1: number) => (_result_1 - _result_1), 1); add((_condition + _1)); }); }) % 3 < _callback)); print("0", r0 % 100003); }
{ const _condition = 1; const _original = 5; const r1 = [2, 1, 9].findIndex((_v: number, _callback: number) => run((add) => { new Set([4, 11]).forEach((_exp: number, _newValue_1: number) => { add((_exp - 1)); }); }) % 3 < _v); print("1", r1 % 100003); }
{ const _exp = 5; const _newValue_1 = 1; const r2 = [1, 4, 1].findIndex((_callback: number, _k_1: number) => { const _length = ([1, 4, 6].some((_original: number) => (_k_1 + _k_1) % 3 < _exp) ? 1 : 0); return ([2, 1, 7].some((_length: number, _v: number) => ([3, 8, 7].every((_callback: number, _newValue: number) => (_newValue * 2) % 3 < _v) ? 1 : 0) % 3 < 2) ? 1 : 0) % 3 < 4; }); print("2", r2 % 100003); }
{ const _callback = 2; const _condition = 5; const r3 = [2, 7, 2].reduce((_callback: number, _k: number) => (_callback * 4), 1); print("3", r3 % 100003); }
{ const x = 2; const _i = 4; const r4 = [1, 8, 6].findIndex((_condition: number, _v: number) => (x - _condition) % 3 < x); print("4", r4 % 100003); }
{ const _k = 4; const _1 = 4; const r5 = ([4, 6, 3].find(() => { const _ = (_k - _1); return (_k - _1) % 3 < _1; }) ?? -7); print("5", r5 % 100003); }
{ const x = 5; const _ = 1; const r6 = run((add) => { new Set([4, 11]).forEach((_result: number) => { add((_result - _result)); }); }); print("6", r6 % 100003); }
{ const _newValue_1 = 4; const _result = 1; const r7 = [4, 8, 3].reduce((x: number, _condition: number) => (x - _result), 1); print("7", r7 % 100003); }
{ const _exp = 3; const _arg0 = 3; const r8 = run((add) => { new Map([[2, 4]]).forEach((_callback: number, _result_1: number) => { add(([1, 4, 2].every((_original: number, _result_1: number) => { const _newValue = ([4, 7, 1].find((_condition: number, _k: number) => (_original + _k) % 3 < _original) ?? -7); return (_newValue * 1) % 3 < _callback; }) ? 1 : 0)); }); }); print("8", r8 % 100003); }
{ const _exp = 1; const _ = 3; const r9 = ([1, 8, 7].every((_original: number, _result_1: number) => { const _callback = [3, 3, 9].findIndex((_original: number, _result: number) => (_exp + _result_1) % 3 < _result); return (_callback + 4) % 3 < _callback; }) ? 1 : 0); print("9", r9 % 100003); }
{ const _newValue_1 = 2; const _v = 5; const r10 = ([4, 8, 6].find((_v: number, _i: number) => { const _original = (_v + _v); return [1, 6, 7].findIndex(() => { const _callback = (_original * _original); return (_v - 5) % 3 < _i; }) % 3 < _original; }) ?? -7); print("10", r10 % 100003); }
{ const x = 4; const _condition = 5; const r11 = ([3, 1, 9].some(() => ([1, 2, 9].every(() => (2 * x) % 3 < x) ? 1 : 0) % 3 < x) ? 1 : 0); print("11", r11 % 100003); }
{ const _original = 5; const _newValue_1 = 2; const r12 = ([2, 7, 4].find((_original: number) => { const _arg0 = [1, 4, 3].findIndex((_exp: number) => [4, 9, 2].findIndex((_condition: number) => (2 - _newValue_1) % 3 < _newValue_1) % 3 < 1); return (5 - 1) % 3 < _original; }) ?? -7); print("12", r12 % 100003); }
{ const _v = 3; const _result = 4; const r13 = ([4, 6, 6].find((_newValue: number, _i: number) => { const _result_1 = (3 - _v); return (_result - _result_1) % 3 < _v; }) ?? -7); print("13", r13 % 100003); }
{ const _i = 3; const _newValue = 2; const r14 = ([1, 4, 1].every((_result_1: number) => (1 - _newValue) % 3 < _result_1) ? 1 : 0); print("14", r14 % 100003); }
{ const _v = 4; const _exp = 4; const r15 = run((add) => { [1, 5, 4].forEach((_original: number) => { add((_original - _v)); }); }); print("15", r15 % 100003); }
{ const _i = 2; const _original = 5; const r16 = sum([1, 9, 2].filter((_callback: number) => { const _v = [2, 3, 6].findIndex((_original: number, _k: number) => (_i - _k) % 3 < _k); return run((add) => { new Set([3, 11]).forEach((_k_1: number) => { const x = (5 + 5); add([2, 2, 3].findIndex((_exp: number, _k_1: number) => (1 - 1) % 3 < _k_1)); }); }) % 3 < _callback; })); print("16", r16 % 100003); }
{ const _result = 1; const _exp = 3; const r17 = run((add) => { [1, 3, 2].forEach((_v: number, _arg0: number) => { add((_v * 3)); }); }); print("17", r17 % 100003); }
{ const _ = 1; const _newValue_1 = 4; const r18 = run((add) => { [1, 6, 1].forEach((_arg0: number, _callback: number) => { add([4, 1, 1].findIndex((_1: number) => (_newValue_1 * _callback) % 3 < _newValue_1)); }); }); print("18", r18 % 100003); }
{ const _v = 1; const _exp = 2; const r19 = sum([3, 4, 8].filter((_1: number, _exp: number) => (4 * _1) % 3 < _1)); print("19", r19 % 100003); }
{ const _newValue_1 = 4; const _1 = 5; const r20 = ([3, 7, 6].some((_arg0: number) => [4, 9, 6].findIndex(() => (_arg0 - _arg0) % 3 < _newValue_1) % 3 < _arg0) ? 1 : 0); print("20", r20 % 100003); }
{ const _v = 3; const _result_1 = 3; const r21 = run((add) => { [1, 8, 1].forEach((x: number, _k: number) => { const _arg0 = run((add) => { [4, 2, 8].forEach(() => { add((_result_1 + _result_1)); }); }); add(([2, 3, 1].every((_original: number) => [2, 8, 9].reduce((_original: number, _: number) => (_k * _v), 1) % 3 < _result_1) ? 1 : 0)); }); }); print("21", r21 % 100003); }
{ const _exp = 1; const x = 4; const r22 = sum([1, 5, 9].mapFiltered((_result: number) => { const _exp = (_result * _result); return ([1, 4, 4].reduce((_1: number, _original: number) => (x - _1), 1) % 3 < 4 ? run((add) => { new Map([[3, 4]]).forEach((_result_1: number, _result: number) => { add((_result_1 * _result_1)); }); }) : undefined); })); print("22", r22 % 100003); }
{ const _arg0 = 2; const _newValue_1 = 1; const r23 = sum([4, 4, 4].map((_callback: number, _length: number) => (5 * 3))); print("23", r23 % 100003); }
{ const _ = 2; const _v = 5; const r24 = run((add) => { new Set([2, 11]).forEach((_k_1: number, _v: number) => { add((_v - _k_1)); }); }); print("24", r24 % 100003); }
{ const _1 = 4; const _i = 1; const r25 = [1, 1, 2].findIndex((_newValue_1: number) => { const _ = (_newValue_1 + _newValue_1); return [3, 8, 1].reduce((_k_1: number, _condition: number) => (_1 * 2), 1) % 3 < _1; }); print("25", r25 % 100003); }
{ const _callback = 4; const _v = 2; const r26 = ([1, 7, 9].find((_condition: number, x: number) => (4 - x) % 3 < x) ?? -7); print("26", r26 % 100003); }
{ const _i = 5; const _k = 4; const r27 = sum([1, 7, 3].filter((_arg0: number, _exp: number) => [3, 3, 6].reduce((_result: number, _1: number) => (_i + 5), 1) % 3 < _k)); print("27", r27 % 100003); }
{ const _k = 4; const _callback = 5; const r28 = [2, 9, 1].findIndex((_newValue: number, _length: number) => { const _1 = sum([1, 7, 9].map((_original: number) => { const _length = (_callback - 1); return (_newValue * 1); })); return (_newValue + _newValue) % 3 < _k; }); print("28", r28 % 100003); }
{ const _k_1 = 4; const _length = 2; const r29 = ([3, 1, 2].some(() => { const _exp = sum([1, 8, 4].filter((_result: number) => (_result - _result) % 3 < _result)); return (_k_1 * _k_1) % 3 < _k_1; }) ? 1 : 0); print("29", r29 % 100003); }
{ const _result_1 = 5; const _length = 4; const r30 = [1, 6, 7].findIndex(() => { const _arg0 = (_result_1 + _result_1); return (_length + 1) % 3 < 2; }); print("30", r30 % 100003); }
{ const _arg0 = 1; const _original = 3; const r31 = [2, 2, 6].findIndex((_1: number, _result_1: number) => (_arg0 * _1) % 3 < _arg0); print("31", r31 % 100003); }
{ const _ = 3; const _original = 3; const r32 = ([1, 9, 5].find((_result: number, _arg0: number) => (_arg0 - 2) % 3 < _arg0) ?? -7); print("32", r32 % 100003); }
{ const _newValue = 1; const _result_1 = 2; const r33 = [1, 7, 3].findIndex((_v: number, _exp: number) => { const _result = (_exp - _newValue); return (_newValue - 5) % 3 < _result_1; }); print("33", r33 % 100003); }
{ const _arg0 = 3; const _k = 2; const r34 = ([2, 8, 7].find(() => (2 + _arg0) % 3 < 4) ?? -7); print("34", r34 % 100003); }
{ const _exp = 3; const _result_1 = 3; const r35 = sum([2, 7, 2].map((_v: number, _arg0: number) => ([1, 8, 9].every((_1: number, _: number) => (_exp * _exp) % 3 < _1) ? 1 : 0))); print("35", r35 % 100003); }
{ const _result = 4; const _i = 3; const r36 = sum([2, 2, 4].filter((x: number, _k: number) => { const _result_1 = sum([4, 5, 2].mapFiltered((_result: number, _i: number) => { const _newValue_1 = (_i * _result); return (sum([4, 8, 5].mapFiltered(() => ((3 - _i) % 3 < _result ? (_result - _result) : undefined))) % 3 < 4 ? (x - _newValue_1) : undefined); })); return (_i + 1) % 3 < 2; })); print("36", r36 % 100003); }
{ const _k_1 = 2; const _exp = 5; const r37 = ([4, 9, 5].some((_result_1: number) => { const _newValue_1 = sum([1, 3, 8].map(() => { const _v = ([2, 9, 2].find(() => (_k_1 + _result_1) % 3 < _exp) ?? -7); return (4 + _k_1); })); return (_k_1 + _exp) % 3 < _exp; }) ? 1 : 0); print("37", r37 % 100003); }
{ const _callback = 5; const _newValue = 2; const r38 = run((add) => { new Set([4, 11]).forEach((_original: number) => { add((_newValue * 4)); }); }); print("38", r38 % 100003); }
{ const _result_1 = 3; const _i = 3; const r39 = ([3, 1, 2].every((_exp: number, _newValue: number) => { const _length = (_result_1 - 3); return (_length - _length) % 3 < _exp; }) ? 1 : 0); print("39", r39 % 100003); }
{ const _length = 1; const _original = 4; const r40 = ([2, 7, 4].find((x: number) => { const _k = (x * x); return (x + x) % 3 < _length; }) ?? -7); print("40", r40 % 100003); }
{ const _i = 3; const _newValue = 3; const r41 = run((add) => { new Map([[4, 5]]).forEach((_v: number, _length: number) => { add((4 * 5)); }); }); print("41", r41 % 100003); }
{ const _newValue = 4; const _1 = 5; const r42 = sum([1, 4, 9].map((_result: number, _v: number) => { const _1 = (_newValue - 1); return (3 - _v); })); print("42", r42 % 100003); }
{ const _exp = 2; const _newValue_1 = 1; const r43 = run((add) => { new Set([3, 11]).forEach((_arg0: number) => { add((_arg0 * _newValue_1)); }); }); print("43", r43 % 100003); }
{ const _k = 3; const _ = 2; const r44 = run((add) => { new Map([[1, 5]]).forEach((x: number, _original: number) => { add((5 - x)); }); }); print("44", r44 % 100003); }
{ const _arg0 = 1; const _i = 3; const r45 = run((add) => { new Map([[2, 4]]).forEach((_result_1: number) => { const _exp = (_result_1 - _result_1); add(run((add) => { new Map([[3, 1]]).forEach(() => { add([1, 2, 9].findIndex((_condition: number, _callback: number) => (_arg0 + _i) % 3 < _i)); }); })); }); }); print("45", r45 % 100003); }
{ const _k = 1; const _length = 2; const r46 = run((add) => { [3, 9, 6].forEach(() => { const _newValue = (1 - 3); add((_length * 5)); }); }); print("46", r46 % 100003); }
{ const _callback = 1; const _newValue_1 = 1; const r47 = sum([1, 2, 4].filter((_newValue_1: number) => [3, 2, 3].reduce((x: number, _result_1: number) => (1 + x), 1) % 3 < _callback)); print("47", r47 % 100003); }
{ const _length = 2; const _i = 4; const r48 = sum([4, 3, 6].filter(() => { const _condition = (_length + _i); return ([3, 3, 8].every((_callback: number) => { const _k = (_condition - _length); return (3 - _condition) % 3 < _i; }) ? 1 : 0) % 3 < 5; })); print("48", r48 % 100003); }
{ const _original = 5; const _condition = 3; const r49 = run((add) => { [3, 3, 4].forEach(() => { add(run((add) => { new Set([2, 11]).forEach((_v: number, _length: number) => { add((_condition * _condition)); }); })); }); }); print("49", r49 % 100003); }
{ const _i = 2; const _ = 4; const r50 = [4, 8, 6].findIndex((_newValue_1: number) => sum([3, 9, 1].filter((_v: number, _k_1: number) => { const _newValue = [4, 5, 6].findIndex((_result: number, _exp: number) => (_result - _v) % 3 < 2); return run((add) => { new Map([[3, 1]]).forEach((_1: number) => { add((3 * 5)); }); }) % 3 < _v; })) % 3 < 3); print("50", r50 % 100003); }
{ const _arg0 = 4; const _k = 4; const r51 = sum([4, 9, 8].mapFiltered((_result: number) => ((_k - 5) % 3 < _k ? run((add) => { [4, 9, 9].forEach((_newValue_1: number) => { add((_newValue_1 - _k)); }); }) : undefined))); print("51", r51 % 100003); }
{ const _k = 3; const _ = 2; const r52 = run((add) => { new Map([[3, 5]]).forEach((_condition: number, _k_1: number) => { add([3, 1, 6].findIndex(() => (_k_1 + _condition) % 3 < 4)); }); }); print("52", r52 % 100003); }
{ const _callback = 3; const _newValue_1 = 4; const r53 = run((add) => { new Map([[4, 2]]).forEach((_condition: number, _exp: number) => { const _i = (_callback + _newValue_1); add((_i - _newValue_1)); }); }); print("53", r53 % 100003); }
{ const _result_1 = 2; const _arg0 = 2; const r54 = [1, 4, 5].findIndex((_k_1: number) => { const _k = (_k_1 - 3); return (_arg0 + _arg0) % 3 < _k; }); print("54", r54 % 100003); }
{ const _length = 2; const _condition = 3; const r55 = sum([3, 8, 6].mapFiltered(() => (run((add) => { [4, 2, 7].forEach((_condition: number) => { add(sum([4, 7, 1].map(() => { const _callback = (_condition + _length); return (_callback + _length); }))); }); }) % 3 < _length ? run((add) => { [2, 1, 1].forEach(() => { const _k_1 = ([2, 5, 3].find((_arg0: number) => { const _ = (_arg0 - 1); return (_length * _arg0) % 3 < 3; }) ?? -7); add((_k_1 + 5)); }); }) : undefined))); print("55", r55 % 100003); }
{ const _i = 3; const _k = 2; const r56 = ([4, 9, 6].some((_v: number, _length: number) => (_i - 3) % 3 < _v) ? 1 : 0); print("56", r56 % 100003); }
{ const _1 = 5; const _arg0 = 4; const r57 = run((add) => { [2, 5, 4].forEach((_k_1: number) => { const _result_1 = (_1 + 2); add(([1, 5, 2].some((_exp: number, _i: number) => [4, 3, 8].findIndex((_length: number) => { const _i = (_k_1 * 1); return (_exp * _k_1) % 3 < _result_1; }) % 3 < _i) ? 1 : 0)); }); }); print("57", r57 % 100003); }
{ const _result = 5; const _1 = 4; const r58 = [1, 3, 4].findIndex((_newValue_1: number) => { const _original = (_result + _newValue_1); return (_newValue_1 - _newValue_1) % 3 < 4; }); print("58", r58 % 100003); }
{ const _exp = 2; const _newValue = 4; const r59 = run((add) => { [1, 2, 4].forEach(() => { add((_newValue - _exp)); }); }); print("59", r59 % 100003); }

//@ random 228
//= kept: `%` of a negative number, and of infinity, is Luau's
const sum = (l: readonly number[]) => { let s = 0; for (const q of l) s = (s * 7 + q) % 100003; return s; };
const run = (f: (add: (n: number) => void) => void) => { let s = 0; f((n) => { s += n; }); return s; };
{ const x = 3; const _1 = 3; const r0 = sum([4, 4, 1].filter((_callback: number, _condition: number) => run((add) => { [1, 2, 8].forEach(() => { const _arg0 = [1, 7, 3].reduce((_length: number, _result_1: number) => (_result_1 - _result_1), 1); add((_condition + _1)); }); }) % 3 < _callback)); print("0", r0 % 100003); }
{ const _condition = 1; const _original = 5; const r1 = [2, 1, 9].findIndex((_v: number, _callback: number) => run((add) => { new Set([4, 11]).forEach((_exp: number, _newValue_1: number) => { add((_exp - 1)); }); }) % 3 < _v); print("1", r1 % 100003); }
{ const _exp = 5; const _newValue_1 = 1; const r2 = [1, 4, 1].findIndex((_callback: number, _k_1: number) => { const _length = ([1, 4, 6].some((_original: number) => (_k_1 + _k_1) % 3 < _exp) ? 1 : 0); return ([2, 1, 7].some((_length: number, _v: number) => ([3, 8, 7].every((_callback: number, _newValue: number) => (_newValue * 2) % 3 < _v) ? 1 : 0) % 3 < 2) ? 1 : 0) % 3 < 4; }); print("2", r2 % 100003); }
{ const _callback = 2; const _condition = 5; const r3 = [2, 7, 2].reduce((_callback: number, _k: number) => (_callback * 4), 1); print("3", r3 % 100003); }
{ const x = 2; const _i = 4; const r4 = [1, 9, 2].findIndex((_k: number) => { const _v = sum([3, 6, 8].filter(() => (x * 4) % 3 < x)); return (x * _i) % 3 < x; }); print("4", r4 % 100003); }
{ const _arg0 = 1; const _ = 1; const r5 = ([1, 6, 5].every(() => (_ - 5) % 3 < _) ? 1 : 0); print("5", r5 % 100003); }
{ const _length = 4; const _arg0 = 1; const r6 = sum([2, 6, 2].mapFiltered((_result_1: number, _callback: number) => { const _ = (_result_1 + _result_1); return (sum([2, 3, 8].mapFiltered((_condition: number, _exp: number) => ((_result_1 + _exp) % 3 < _arg0 ? (_callback * _exp) : undefined))) % 3 < _callback ? (_arg0 - _result_1) : undefined); })); print("6", r6 % 100003); }
{ const _result_1 = 5; const _newValue_1 = 3; const r7 = run((add) => { [4, 8, 4].forEach((_newValue_1: number, _arg0: number) => { add((_newValue_1 * 1)); }); }); print("7", r7 % 100003); }
{ const _result_1 = 1; const _length = 4; const r8 = run((add) => { [1, 8, 4].forEach((_result_1: number) => { add((_length + _result_1)); }); }); print("8", r8 % 100003); }
{ const _original = 3; const _newValue = 3; const r9 = [1, 6, 1].findIndex((_v: number) => { const _k_1 = run((add) => { new Map([[2, 4]]).forEach((_k: number, _newValue_1: number) => { add((_k * 5)); }); }); return [4, 9, 2].reduce((_newValue: number, _condition: number) => (_newValue * _condition), 1) % 3 < _v; }); print("9", r9 % 100003); }
{ const _original = 1; const _callback = 4; const r10 = sum([3, 1, 5].filter((_k_1: number) => run((add) => { [3, 6, 5].forEach((_exp: number, _newValue: number) => { add((1 + 5)); }); }) % 3 < 5)); print("10", r10 % 100003); }
{ const _v = 2; const _1 = 5; const r11 = sum([3, 1, 9].filter((_k_1: number) => (_v - _k_1) % 3 < _k_1)); print("11", r11 % 100003); }
{ const _original = 5; const _newValue_1 = 2; const r12 = ([2, 7, 4].find((_original: number) => { const _arg0 = [1, 4, 3].findIndex((_exp: number) => [4, 9, 2].findIndex((_condition: number) => (2 - _newValue_1) % 3 < _newValue_1) % 3 < 1); return (5 - 1) % 3 < _original; }) ?? -7); print("12", r12 % 100003); }
{ const _v = 3; const _result = 4; const r13 = ([4, 6, 6].find((_newValue: number, _i: number) => { const _result_1 = (3 - _v); return (_result - _result_1) % 3 < _v; }) ?? -7); print("13", r13 % 100003); }
{ const _i = 3; const _newValue = 2; const r14 = ([1, 4, 1].every((_result_1: number) => (1 - _newValue) % 3 < _result_1) ? 1 : 0); print("14", r14 % 100003); }
{ const _v = 4; const _exp = 4; const r15 = run((add) => { [1, 8, 5].forEach((_i: number, _original: number) => { add((3 - _i)); }); }); print("15", r15 % 100003); }
{ const _original = 1; const _i = 2; const r16 = sum([2, 6, 7].mapFiltered((_condition: number) => { const _original = ([4, 7, 4].every((_k_1: number) => (5 - 3) % 3 < _i) ? 1 : 0); return (([2, 5, 3].find((x: number, _callback: number) => { const _arg0 = (_original - 5); return (_condition * _i) % 3 < _arg0; }) ?? -7) % 3 < 4 ? (_condition - _condition) : undefined); })); print("16", r16 % 100003); }
{ const _i = 5; const _condition = 5; const r17 = ([1, 8, 3].find((_condition: number) => { const _v = (_condition - 3); return ([3, 2, 5].some((_result_1: number) => { const _condition = (2 * 3); return (_i + _condition) % 3 < _i; }) ? 1 : 0) % 3 < _i; }) ?? -7); print("17", r17 % 100003); }
{ const _1 = 5; const _v = 5; const r18 = sum([1, 5, 4].mapFiltered((_condition: number) => ((_1 * _1) % 3 < 3 ? ([3, 4, 2].every((_exp: number, _1: number) => sum([1, 1, 2].filter((x: number) => { const _exp = (_v - _v); return (_condition + _exp) % 3 < _1; })) % 3 < 4) ? 1 : 0) : undefined))); print("18", r18 % 100003); }
{ const _callback = 2; const _exp = 1; const r19 = run((add) => { [2, 8, 6].forEach((_k: number) => { add((_exp - _callback)); }); }); print("19", r19 % 100003); }
{ const _arg0 = 4; const _k = 4; const r20 = ([3, 1, 4].every((_result_1: number, _condition: number) => (_result_1 * 4) % 3 < 2) ? 1 : 0); print("20", r20 % 100003); }
{ const _callback = 4; const _k = 2; const r21 = ([4, 4, 4].some((_result_1: number, x: number) => (x - x) % 3 < _k) ? 1 : 0); print("21", r21 % 100003); }
{ const _newValue = 3; const _arg0 = 4; const r22 = sum([4, 8, 3].filter((_newValue_1: number) => { const _result_1 = (1 * _arg0); return (_arg0 * _result_1) % 3 < 1; })); print("22", r22 % 100003); }
{ const _result = 2; const _newValue_1 = 2; const r23 = sum([2, 1, 7].map(() => (_result - 4))); print("23", r23 % 100003); }
{ const _condition = 3; const _length = 1; const r24 = ([4, 2, 1].find((_newValue: number) => ([4, 3, 9].every((_k_1: number, _: number) => { const _length = sum([2, 6, 4].filter((_: number) => (_newValue + _) % 3 < _condition)); return sum([2, 9, 2].map((_newValue_1: number, _condition: number) => (3 - 3))) % 3 < _condition; }) ? 1 : 0) % 3 < _length) ?? -7); print("24", r24 % 100003); }
{ const _original = 4; const x = 3; const r25 = ([1, 8, 5].some((_result_1: number, _length: number) => { const _newValue_1 = (_result_1 * _length); return (_length + _length) % 3 < _length; }) ? 1 : 0); print("25", r25 % 100003); }
{ const _arg0 = 4; const _k_1 = 1; const r26 = ([3, 8, 1].find((_1: number, _: number) => (_arg0 + _) % 3 < 3) ?? -7); print("26", r26 % 100003); }
{ const _length = 4; const _i = 2; const r27 = run((add) => { [4, 2, 6].forEach((_: number) => { add(([3, 5, 2].some((_newValue: number) => (3 * _newValue) % 3 < _length) ? 1 : 0)); }); }); print("27", r27 % 100003); }
{ const _result = 4; const _v = 2; const r28 = ([1, 4, 5].some((_i: number) => { const _v = (_i - _result); return (1 - 3) % 3 < _v; }) ? 1 : 0); print("28", r28 % 100003); }
{ const _original = 5; const _k_1 = 4; const r29 = run((add) => { new Map([[2, 8]]).forEach((_condition: number) => { add((5 + _original)); }); }); print("29", r29 % 100003); }
{ const _i = 1; const _ = 1; const r30 = run((add) => { new Map([[2, 6]]).forEach((_k_1: number, _newValue_1: number) => { add(sum([1, 4, 9].filter((_newValue_1: number) => { const x = run((add) => { new Set([1, 11]).forEach((_i: number) => { const _v = (_ * _); add((_k_1 + 1)); }); }); return (_k_1 * 4) % 3 < _k_1; }))); }); }); print("30", r30 % 100003); }
{ const _length = 3; const _newValue = 1; const r31 = ([3, 3, 5].every((_length: number, _1: number) => (_newValue - _newValue) % 3 < _1) ? 1 : 0); print("31", r31 % 100003); }
{ const _1 = 2; const _newValue = 3; const r32 = ([3, 4, 2].every((_exp: number) => sum([1, 2, 3].map(() => { const _newValue_1 = (4 + _newValue); return (_newValue_1 - _newValue_1); })) % 3 < _exp) ? 1 : 0); print("32", r32 % 100003); }
{ const _condition = 2; const _ = 1; const r33 = ([3, 1, 1].some((_i: number) => { const _result = (_i * _); return (_i - _i) % 3 < _i; }) ? 1 : 0); print("33", r33 % 100003); }
{ const _ = 4; const _result = 4; const r34 = run((add) => { new Map([[3, 7]]).forEach((x: number, _length: number) => { add((_ * _result)); }); }); print("34", r34 % 100003); }
{ const _exp = 4; const _newValue = 3; const r35 = ([3, 8, 5].every((_i: number) => { const _result = (2 + 5); return (4 - 5) % 3 < _i; }) ? 1 : 0); print("35", r35 % 100003); }
{ const x = 5; const _result = 5; const r36 = run((add) => { [2, 9, 9].forEach((_original: number) => { const _newValue_1 = run((add) => { new Map([[1, 9]]).forEach((_k: number) => { const _newValue_1 = (_original + _k); add((2 * 2)); }); }); add((x - 2)); }); }); print("36", r36 % 100003); }
{ const _1 = 1; const _condition = 3; const r37 = run((add) => { new Set([2, 11]).forEach(() => { const _k_1 = (_condition - 2); add((_1 - 5)); }); }); print("37", r37 % 100003); }
{ const _original = 4; const _newValue_1 = 5; const r38 = [3, 4, 8].findIndex((_result: number, _: number) => { const x = (_result - _newValue_1); return (_ - _newValue_1) % 3 < 2; }); print("38", r38 % 100003); }
{ const _condition = 3; const _k = 4; const r39 = [4, 1, 2].findIndex((_length: number, _result: number) => (_length + _length) % 3 < _condition); print("39", r39 % 100003); }
{ const x = 5; const _k = 5; const r40 = ([3, 5, 6].every((_k_1: number) => (x - x) % 3 < _k) ? 1 : 0); print("40", r40 % 100003); }
{ const _callback = 4; const _original = 2; const r41 = run((add) => { new Map([[3, 2]]).forEach((_original: number) => { add(([2, 2, 4].find(() => (_original + 1) % 3 < 2) ?? -7)); }); }); print("41", r41 % 100003); }
{ const _result_1 = 5; const _result = 2; const r42 = [3, 5, 8].reduce((_v: number, _: number) => (_result_1 * _result), 1); print("42", r42 % 100003); }
{ const _ = 2; const _exp = 1; const r43 = run((add) => { [4, 6, 1].forEach(() => { add((_ + _exp)); }); }); print("43", r43 % 100003); }
{ const _k_1 = 5; const _callback = 5; const r44 = run((add) => { [4, 1, 7].forEach(() => { add((_callback + _k_1)); }); }); print("44", r44 % 100003); }
{ const _1 = 3; const x = 4; const r45 = ([4, 1, 7].every((_callback: number) => (2 - _1) % 3 < x) ? 1 : 0); print("45", r45 % 100003); }
{ const _exp = 5; const _k = 5; const r46 = ([1, 1, 8].every((_i: number) => ([2, 8, 1].every((_k: number) => { const _k_1 = (3 * _i); return (_exp + 5) % 3 < 1; }) ? 1 : 0) % 3 < _exp) ? 1 : 0); print("46", r46 % 100003); }
{ const _newValue = 3; const _k = 1; const r47 = sum([2, 7, 7].mapFiltered((_newValue_1: number) => { const _length = ([4, 7, 4].find((x: number, _arg0: number) => (1 + x) % 3 < _newValue_1) ?? -7); return (run((add) => { [1, 5, 8].forEach((_i: number) => { add((_newValue_1 * 5)); }); }) % 3 < 5 ? (3 - _length) : undefined); })); print("47", r47 % 100003); }
{ const _newValue_1 = 1; const _result = 3; const r48 = sum([1, 4, 9].mapFiltered(() => ((_newValue_1 + _newValue_1) % 3 < _result ? (3 - _newValue_1) : undefined))); print("48", r48 % 100003); }
{ const _exp = 2; const _newValue_1 = 1; const r49 = run((add) => { new Set([3, 11]).forEach((_arg0: number) => { add((_arg0 * _newValue_1)); }); }); print("49", r49 % 100003); }
{ const _k = 3; const _ = 2; const r50 = run((add) => { new Map([[1, 2]]).forEach(() => { add((_k * _k)); }); }); print("50", r50 % 100003); }
{ const _ = 3; const _arg0 = 1; const r51 = run((add) => { new Map([[2, 5]]).forEach((_: number, _result_1: number) => { const _i = run((add) => { new Set([4, 11]).forEach((_v: number) => { add(run((add) => { new Map([[2, 9]]).forEach(() => { add((_result_1 - _arg0)); }); })); }); }); add((_i * 3)); }); }); print("51", r51 % 100003); }
{ const _callback = 5; const _k = 1; const r52 = run((add) => { [1, 4, 6].forEach((_newValue: number) => { add(([4, 6, 7].every((_newValue: number) => (_callback + _newValue) % 3 < _k) ? 1 : 0)); }); }); print("52", r52 % 100003); }
{ const _k_1 = 4; const _result = 1; const r53 = [2, 9, 3].reduce((_k_1: number, _result_1: number) => (5 - _result_1), 1); print("53", r53 % 100003); }
{ const _newValue_1 = 2; const x = 2; const r54 = sum([2, 7, 6].map((_newValue: number) => { const _callback = (x * _newValue); return run((add) => { [1, 9, 8].forEach((_result: number, _callback: number) => { add([2, 2, 8].findIndex((_newValue: number) => (_callback + _newValue_1) % 3 < _newValue)); }); }); })); print("54", r54 % 100003); }
{ const _newValue_1 = 4; const _result = 1; const r55 = sum([1, 2, 4].filter(() => sum([3, 3, 4].filter(() => { const _callback = (_result - _result); return run((add) => { [3, 6, 9].forEach((_exp: number, _i: number) => { add((_result * _callback)); }); }) % 3 < _result; })) % 3 < 5)); print("55", r55 % 100003); }
{ const _callback = 2; const _v = 3; const r56 = sum([1, 8, 2].mapFiltered((_original: number) => (([1, 5, 8].some((_result: number) => (2 + _original) % 3 < _original) ? 1 : 0) % 3 < _callback ? (1 - _callback) : undefined))); print("56", r56 % 100003); }
{ const _v = 5; const _ = 1; const r57 = run((add) => { new Map([[4, 3]]).forEach((_result_1: number) => { add((_result_1 + 1)); }); }); print("57", r57 % 100003); }
{ const _newValue_1 = 1; const _callback = 5; const r58 = ([3, 4, 3].find((_: number, _result_1: number) => (_newValue_1 + _result_1) % 3 < 1) ?? -7); print("58", r58 % 100003); }
{ const _result_1 = 3; const _k_1 = 2; const r59 = sum([1, 5, 7].mapFiltered((_k: number, _newValue_1: number) => { const _original = sum([3, 1, 4].map((_i: number) => (_k_1 * 5))); return ([3, 1, 6].findIndex(() => (_result_1 + _original) % 3 < 4) % 3 < _original ? (_newValue_1 * _k) : undefined); })); print("59", r59 % 100003); }

//@ reduce untouched
const l = [1, 2, 3]; print(l.reduce((a, b) => a + b), l.reduce((a, b, i) => a + b * i, 10), l.reduce((_i, b) => _i + b, 0));

//@ object keys unused k
const ks = ["a", "b"]; print(ks.map((_k, i) => i).join()); ks.forEach((_k, i) => print(i));

//@ forof names
for (const _ of [1, 2]) print(_); for (const _k of [3]) print(_k); for (const [_k, _v] of new Map([["a", 1]])) print(_k, _v); for (const [_v] of new Map([["a", 1]])) print(_v); for (const _i of $range(1, 2)) print(_i); for (const _v of new Set([4])) print(_v);

//@ forof nested inline names
for (const _k of [3, 4]) { print([1, 2].map((x) => x + _k).join(), [5, 6].filter((x, i) => i + 3 === _k).join()); } for (const _i of [1, 2]) print([1, 2, 3].find((x) => x > _i), [1, 2, 3].findIndex((x) => x > _i));

//@ inline then forof captured
const l = [[1, 2], [3]]; l.forEach((_v) => { for (const _k of _v) print(_k); }); l.forEach((_v, _k) => { for (const _i of _v) print(_i, _k); });

//@ k outer AND k 1 param
const _k = 1; print(_k, [1, 2].map((_k_1) => _k_1 * 2).join());

//@ nested: outer index k inner first param k 1
print([1, 2].map((x, _k) => [5, 6].map((_k_1, i) => i + _k).join()).join("|"));

//@ index of outer unused in inner with unnamed
const _ = [9]; [1, 2].forEach((x) => { _.forEach((y) => { print(x + y); }); }); [1].forEach((x) => { [2].forEach((y) => { print(_.size(), x, y); }); });

//@ outer iter by foreach index param used
const _ = 7; [1, 2].forEach((x, i) => print(i, _)); [1, 2].forEach((x, i) => print(x, _));

//@ from destructure hole and Map
const [_, b] = [5, 6]; new Map([["k", 1]]).forEach((v) => { if (v < _) print("ok", b); });

//@ as function called
const _ = (s: string) => s.upper(); ["a", "b"].forEach((s) => print(_(s)));

//@ in closure
const _ = 3; const fs = new Array<() => number>(); [1].forEach((x) => fs.push(() => _ + x)); print(fs[0]());

//@ function param
function f(_: { n: number }, l: number[]) { return l.filter((x) => x < _.n).size(); } print(f({ n: 3 }, [1, 2, 3]));

//@ 242
const _k = 1; print([5, 9].every((_k_1, i) => _k_1 > i));

//@ 243
const _k = 1; print([5, 9].every((_k_1, i) => i < 2));

//@ d keys
const prices = { sword: 5, bow: 9 }; let y = 0; const rows: [string, number][] = [["a", 1], ["b", 2]]; print(rows.map((_k, i) => i * 40).join());

//@ loop var table push
//= allowed: `push` and `unshift` take spreads anywhere
const res: string[] = [];
const map = new Map([["a", 1]]);
for (const [table, next] of map) {
	res.push(table);
	res.push(...[tostring(next)]);
	[1].forEach((x) => res.push(table + x));
	const copy = [...res, "z"];
	print(copy.join(","), copy.indexOf(table) !== -1);
}

//@ map set forEach
//= allowed: names that Luau reserves or can't have are renamed
const m = new Map([[1, "a"]]);
const s = new Set([5]);
const out: string[] = [];
m.forEach((v, k) => out.push(`${k}${v}`));
m.forEach((v, k, self) => self.size() > 0 && out.push(v));
s.forEach((v) => (v > 4 ? out.push("big") : out.push("small")));
s.forEach((v, w) => v === w && out.push("same"));
print(out.join(","));

//@ shadow math
//= allowed: `push` and `unshift` take spreads anywhere
const list = [1, 2, 3];
function outer(_list: number[], _length = 9) {
	const _array = [..._list, _length];
	_list.push(..._array);
	const _result = _list.find((_v) => _v === 9);
	return `${_result} ${_array.size()} ${_list.size()} ${_length}`;
}
print(outer(list), list.join(","));

//@ renamed names
//= own: names that Luau reserves or can't have are renamed
//> 2, 3 3 4 5 error
const type = [1, 2].map((table) => table + 1); let end = 0; for (const script of type) { if (script === 2) continue; end += script; }
function next(string: number) { return string + end; } class error { math = 3; get(self: number) { return self + this.math; } }
print(type.join(), end, next(1), new error().get(2), tostring(error));

//@ renamed loops
//= allowed: names that Luau reserves or can't have are renamed
const out: Array<() => number> = []; for (let end = 0, type = 5; end < 3; end++, type--) { if (end === 1) continue; out.push(() => end * 10 + type); } print(out.map((next) => next()).join());
let until = 0; do { until++; if (until === 2) continue; } while (until < 4); print(until);

//@ renamed destructure
//= allowed: names that Luau reserves or can't have are renamed
const { type: t2, ["end"]: then = 4 } = { type: "a" } as { type: string; end?: number }; const [table, ...string] = [1, 2, 3]; print(t2, then, table, string.join());

//@ renamed params
//= allowed: names that Luau reserves or can't have are renamed
const fn = ({ end, type = 3 }: { end: number; type?: number }, [math]: number[], ...table: number[]) => end + type + math + table.size(); print(fn({ end: 1 }, [2]), fn({ end: 1, type: 1 }, [2], 5, 6));

//@ odd parameter name
//= allowed: names that Luau reserves or can't have are renamed
const größe = 1; const end = 2; const $a = 3; class A { v = größe + end + $a; constructor(größe: number, end = 7, public $a = 5) { print(größe, end, this.$a); } } print(new A(4).v);

//@ odd loop name
//= allowed: names that Luau reserves or can't have are renamed
const fs: Array<() => number> = []; for (let größe = 0, $i = 5; größe < 3; größe++, $i--) { if (größe === 1) continue; fs.push(() => größe * 10 + $i); { const größe = 9; const $i = 8; if ($i > größe) continue; } } print(fs.map((f) => f()).join());

//@ odd class and enum
//= own: names that Luau reserves or can't have are renamed
//> g0 Tür
enum Größe { Klein, Groß = "g" } class Tür { static höhe = Größe.Groß; öffne() { return `${Tür.höhe}${Größe.Klein}`; } } print(new Tür().öffne(), tostring(Tür));

//@ odd optional
//= allowed: names that Luau reserves or can't have are renamed
interface O { ä?: { ö?: number } } const ö: O | undefined = { ä: { ö: 0 } }; const p = ö as O | undefined; print(p?.ä?.ö ?? "none", p?.ä?.ö || "falsy");

//@ odd members
//= allowed: names that Luau reserves or can't have are renamed
class A { end = 1; static nil = 2; größe() { return this.end; } static ä() { return A.nil; } ["not"] = 4; } const a = new A(); a.end += 1; a.end++; print(a.end, A.nil, a.größe(), A.ä(), a.not); const { end, not: ü } = a; print(end, ü); delete (a as { end?: number }).end; print(a.end === undefined);

//@ method decorator and heritage
//= fixed: a function is written before the first statement that may call it
class Bb { hi() { return "hi" } }
class A extends mix(Bb) { @log m() { return 1 } }
function mix(b: typeof Bb) { return b }
function log(_t: object, k: string, _d: unknown) { print("log", k, side()) }
function side() { return 2 }
print(new A().hi());

//@ this and self
//= allowed: names that Luau reserves or can't have are renamed
class A { c = 0; run() { for (let i = 0; this.c < 3; this.c++) { const self = this.c; print(self, i); if (self > 5) return; } } } new A().run();

//@ reserved name
//= allowed: names that Luau reserves or can't have are renamed
const n = [3][0]; for (let type = 0; type < n; type++) { print(type); const f = () => type; f(); }

//@ a renamed parameter beside temporaries
//= allowed: names that Luau reserves or can't have are renamed
class Purchase { message: string; constructor(run: () => void, error: string) { try { run(); } catch (error) { print(typeIs(error, "table")); } this.message = error; } }
print(new Purchase(() => { throw { code: 1 }; }, "Not enough coins").message);
function* steps() { yield 1; yield 2; }
class Tour { constructor(next: () => void, self: string) { for (const x of steps()) print(x, self); next(); } }
new Tour(() => print("next"), "me");

//@ a parameter that an initializer hides, beside temporaries
//= fixed: a property initializer reads the variable around the class, not the constructor's
const result = 3; const value = 4;
class Inv { total = [1, 2].reduce((a, b) => a + b, result); list = [5].map((x) => x + value); got: number[]; constructor(result: number, value: number) { this.got = [result, value]; } }
const inv = new Inv(7, 8); print(inv.total, inv.list[0], inv.got[0], inv.got[1]);
