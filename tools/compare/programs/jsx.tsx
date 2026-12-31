//@ ctor reading let mutated by child
namespace React { export function createElement(t: unknown, p?: unknown, ...c: unknown[]) { const q = p as { [k: string]: { x: number } }; print(t, q && q.a && q.a.x, c.size()); return 1; } }
let i = 1; const o = { v: 1 };
<frame a={{ x: i }} b={[1].map(() => (i = 5))} />;
<frame a={{ x: o.v }}>{[1].map(() => (o.v = 5))}</frame>;
print(i, o.v);

//@ props closures key
namespace React { export function createElement(t: unknown, p?: unknown, ...c: unknown[]) { print(t, c.size()); return t; } }
const l = ["a", "b"]; print(l.map((n) => <frame Key={n}>{l.map((m) => <frame Key={n + m} />)}</frame>).size());

//@ find in cond of ternary child
namespace React { export function createElement(t: unknown, p?: unknown, ...c: unknown[]) { print(t, c.size()); return t; } }
const l = ["a", "b"]; let q = 0; <frame a={q}>{l.some((x) => { q++; return x === "b"; }) ? <frame a={q} /> : undefined}{q}</frame>; print(q);

//@ attrs order counters
type P = { [k: string]: unknown } | {}; type C = (p: P) => string;
let log = ""; const ev = <T,>(t: T, n: string): T => { log += n; return t; };
const show = (v: unknown): string => typeIs(v, "table") ? "T" : `${v}`;
namespace React { export let created = 0; export const Fragment: C = () => "frag"; export function createElement(t: string | C, p?: P, ...c: defined[]): string { created++; let s = typeIs(t, "string") ? t : t(p ?? {}); const ks = new Array<string>(); for (const [k, v] of pairs(p ?? {})) ks.push(`${k}=${show(v)}`); ks.sort(); return `<${s} ${ks.join(" ")}>${c.map((x) => show(x)).join("|")}`; } }
let n = 0; const nxt = () => { n += 1; return n; }; let l = [1, 2, 3];
const A: C = () => "A"; const B: C = () => "B"; let M: C = A;
print(<frame a={n} b={nxt()} c={n} d={n++} e={n} f={++n} />, n);

//@ children order
type P = { [k: string]: unknown } | {}; type C = (p: P) => string;
let log = ""; const ev = <T,>(t: T, n: string): T => { log += n; return t; };
const show = (v: unknown): string => typeIs(v, "table") ? "T" : `${v}`;
namespace React { export let created = 0; export const Fragment: C = () => "frag"; export function createElement(t: string | C, p?: P, ...c: defined[]): string { created++; let s = typeIs(t, "string") ? t : t(p ?? {}); const ks = new Array<string>(); for (const [k, v] of pairs(p ?? {})) ks.push(`${k}=${show(v)}`); ks.sort(); return `<${s} ${ks.join(" ")}>${c.map((x) => show(x)).join("|")}`; } }
let n = 0; const nxt = () => { n += 1; return n; }; let l = [1, 2, 3];
const A: C = () => "A"; const B: C = () => "B"; let M: C = A;
print(<frame a={n}>{n}{nxt()}{n}{n++}{n}</frame>, n);

//@ mutable tag
type P = { [k: string]: unknown } | {}; type C = (p: P) => string;
let log = ""; const ev = <T,>(t: T, n: string): T => { log += n; return t; };
const show = (v: unknown): string => typeIs(v, "table") ? "T" : `${v}`;
namespace React { export let created = 0; export const Fragment: C = () => "frag"; export function createElement(t: string | C, p?: P, ...c: defined[]): string { created++; let s = typeIs(t, "string") ? t : t(p ?? {}); const ks = new Array<string>(); for (const [k, v] of pairs(p ?? {})) ks.push(`${k}=${show(v)}`); ks.sort(); return `<${s} ${ks.join(" ")}>${c.map((x) => show(x)).join("|")}`; } }
let n = 0; const nxt = () => { n += 1; return n; }; let l = [1, 2, 3];
const A: C = () => "A"; const B: C = () => "B"; let M: C = A;
print(<M a={(M = B, 1)} />);

//@ mutable tag assign
type P = { [k: string]: unknown } | {}; type C = (p: P) => string;
let log = ""; const ev = <T,>(t: T, n: string): T => { log += n; return t; };
const show = (v: unknown): string => typeIs(v, "table") ? "T" : `${v}`;
namespace React { export let created = 0; export const Fragment: C = () => "frag"; export function createElement(t: string | C, p?: P, ...c: defined[]): string { created++; let s = typeIs(t, "string") ? t : t(p ?? {}); const ks = new Array<string>(); for (const [k, v] of pairs(p ?? {})) ks.push(`${k}=${show(v)}`); ks.sort(); return `<${s} ${ks.join(" ")}>${c.map((x) => show(x)).join("|")}`; } }
let n = 0; const nxt = () => { n += 1; return n; }; let l = [1, 2, 3];
const A: C = () => "A"; const B: C = () => "B"; let M: C = A;
print(<M a={[1].map((x) => { M = B; return x; })[0]}>{1}</M>, <M />);

//@ children inline map
type P = { [k: string]: unknown } | {}; type C = (p: P) => string;
let log = ""; const ev = <T,>(t: T, n: string): T => { log += n; return t; };
const show = (v: unknown): string => typeIs(v, "table") ? "T" : `${v}`;
namespace React { export let created = 0; export const Fragment: C = () => "frag"; export function createElement(t: string | C, p?: P, ...c: defined[]): string { created++; let s = typeIs(t, "string") ? t : t(p ?? {}); const ks = new Array<string>(); for (const [k, v] of pairs(p ?? {})) ks.push(`${k}=${show(v)}`); ks.sort(); return `<${s} ${ks.join(" ")}>${c.map((x) => show(x)).join("|")}`; } }
let n = 0; const nxt = () => { n += 1; return n; }; let l = [1, 2, 3];
const A: C = () => "A"; const B: C = () => "B"; let M: C = A;
print(<frame>{l.map((x) => <frame k={x} />).join()}{l.filter((x) => x > 1).size()}</frame>);

//@ inline map mutates attr
type P = { [k: string]: unknown } | {}; type C = (p: P) => string;
let log = ""; const ev = <T,>(t: T, n: string): T => { log += n; return t; };
const show = (v: unknown): string => typeIs(v, "table") ? "T" : `${v}`;
namespace React { export let created = 0; export const Fragment: C = () => "frag"; export function createElement(t: string | C, p?: P, ...c: defined[]): string { created++; let s = typeIs(t, "string") ? t : t(p ?? {}); const ks = new Array<string>(); for (const [k, v] of pairs(p ?? {})) ks.push(`${k}=${show(v)}`); ks.sort(); return `<${s} ${ks.join(" ")}>${c.map((x) => show(x)).join("|")}`; } }
let n = 0; const nxt = () => { n += 1; return n; }; let l = [1, 2, 3];
const A: C = () => "A"; const B: C = () => "B"; let M: C = A;
print(<frame a={l.size()} b={l.map((x) => { n += x; return x; }).size()} c={n} />);

//@ spread clone attr
type P = { [k: string]: unknown } | {}; type C = (p: P) => string;
let log = ""; const ev = <T,>(t: T, n: string): T => { log += n; return t; };
const show = (v: unknown): string => typeIs(v, "table") ? "T" : `${v}`;
namespace React { export let created = 0; export const Fragment: C = () => "frag"; export function createElement(t: string | C, p?: P, ...c: defined[]): string { created++; let s = typeIs(t, "string") ? t : t(p ?? {}); const ks = new Array<string>(); for (const [k, v] of pairs(p ?? {})) ks.push(`${k}=${show(v)}`); ks.sort(); return `<${s} ${ks.join(" ")}>${c.map((x) => show(x)).join("|")}`; } }
let n = 0; const nxt = () => { n += 1; return n; }; let l = [1, 2, 3];
const A: C = () => "A"; const B: C = () => "B"; let M: C = A;
print(<frame a={[...l]} b={l.push(4)} c={[...l].size()} />, l.size());

//@ spread props
type P = { [k: string]: unknown } | {}; type C = (p: P) => string;
let log = ""; const ev = <T,>(t: T, n: string): T => { log += n; return t; };
const show = (v: unknown): string => typeIs(v, "table") ? "T" : `${v}`;
namespace React { export let created = 0; export const Fragment: C = () => "frag"; export function createElement(t: string | C, p?: P, ...c: defined[]): string { created++; let s = typeIs(t, "string") ? t : t(p ?? {}); const ks = new Array<string>(); for (const [k, v] of pairs(p ?? {})) ks.push(`${k}=${show(v)}`); ks.sort(); return `<${s} ${ks.join(" ")}>${c.map((x) => show(x)).join("|")}`; } }
let n = 0; const nxt = () => { n += 1; return n; }; let l = [1, 2, 3];
const A: C = () => "A"; const B: C = () => "B"; let M: C = A;
const p = { a: 1, b: 2 }; print(<frame {...p} b={n++} c={n} {...{ d: n++ }} e={n} />);

//@ nested element order
type P = { [k: string]: unknown } | {}; type C = (p: P) => string;
let log = ""; const ev = <T,>(t: T, n: string): T => { log += n; return t; };
const show = (v: unknown): string => typeIs(v, "table") ? "T" : `${v}`;
namespace React { export let created = 0; export const Fragment: C = () => "frag"; export function createElement(t: string | C, p?: P, ...c: defined[]): string { created++; let s = typeIs(t, "string") ? t : t(p ?? {}); const ks = new Array<string>(); for (const [k, v] of pairs(p ?? {})) ks.push(`${k}=${show(v)}`); ks.sort(); return `<${s} ${ks.join(" ")}>${c.map((x) => show(x)).join("|")}`; } }
let n = 0; const nxt = () => { n += 1; return n; }; let l = [1, 2, 3];
const A: C = () => "A"; const B: C = () => "B"; let M: C = A;
print(<A a={ev(1, "1")}><B b={ev(2, "2")}>{ev(3, "3")}</B>{[4].map((x) => ev(x, "4"))[0]}<A c={ev(5, "5")} /></A>, log);

//@ nested element order prereq
type P = { [k: string]: unknown } | {}; type C = (p: P) => string;
let log = ""; const ev = <T,>(t: T, n: string): T => { log += n; return t; };
const show = (v: unknown): string => typeIs(v, "table") ? "T" : `${v}`;
namespace React { export let created = 0; export const Fragment: C = () => "frag"; export function createElement(t: string | C, p?: P, ...c: defined[]): string { created++; let s = typeIs(t, "string") ? t : t(p ?? {}); const ks = new Array<string>(); for (const [k, v] of pairs(p ?? {})) ks.push(`${k}=${show(v)}`); ks.sort(); return `<${s} ${ks.join(" ")}>${c.map((x) => show(x)).join("|")}`; } }
let n = 0; const nxt = () => { n += 1; return n; }; let l = [1, 2, 3];
const A: C = () => "A"; const B: C = () => "B"; let M: C = A;
print(<A a={n++}><B b={n++}>{n++}</B>{[4].map(() => n++)[0]}<A c={n++} /></A>, n);

//@ fragment
type P = { [k: string]: unknown } | {}; type C = (p: P) => string;
let log = ""; const ev = <T,>(t: T, n: string): T => { log += n; return t; };
const show = (v: unknown): string => typeIs(v, "table") ? "T" : `${v}`;
namespace React { export let created = 0; export const Fragment: C = () => "frag"; export function createElement(t: string | C, p?: P, ...c: defined[]): string { created++; let s = typeIs(t, "string") ? t : t(p ?? {}); const ks = new Array<string>(); for (const [k, v] of pairs(p ?? {})) ks.push(`${k}=${show(v)}`); ks.sort(); return `<${s} ${ks.join(" ")}>${c.map((x) => show(x)).join("|")}`; } }
let n = 0; const nxt = () => { n += 1; return n; }; let l = [1, 2, 3];
const A: C = () => "A"; const B: C = () => "B"; let M: C = A;
print(<>{n++}{n}<A />{l.map((x) => x + n)[0]}</>);

//@ factory after
type P = { [k: string]: unknown } | {}; type C = (p: P) => string;
let log = ""; const ev = <T,>(t: T, n: string): T => { log += n; return t; };
const show = (v: unknown): string => typeIs(v, "table") ? "T" : `${v}`;
namespace React { export let created = 0; export const Fragment: C = () => "frag"; export function createElement(t: string | C, p?: P, ...c: defined[]): string { created++; let s = typeIs(t, "string") ? t : t(p ?? {}); const ks = new Array<string>(); for (const [k, v] of pairs(p ?? {})) ks.push(`${k}=${show(v)}`); ks.sort(); return `<${s} ${ks.join(" ")}>${c.map((x) => show(x)).join("|")}`; } }
let n = 0; const nxt = () => { n += 1; return n; }; let l = [1, 2, 3];
const A: C = () => "A"; const B: C = () => "B"; let M: C = A;
print(React.createElement(A, { a: n++ }, `${n++}`, l.map((x) => x + n).join()), n);

//@ factory explicit filter
type P = { [k: string]: unknown } | {}; type C = (p: P) => string;
let log = ""; const ev = <T,>(t: T, n: string): T => { log += n; return t; };
const show = (v: unknown): string => typeIs(v, "table") ? "T" : `${v}`;
namespace React { export let created = 0; export const Fragment: C = () => "frag"; export function createElement(t: string | C, p?: P, ...c: defined[]): string { created++; let s = typeIs(t, "string") ? t : t(p ?? {}); const ks = new Array<string>(); for (const [k, v] of pairs(p ?? {})) ks.push(`${k}=${show(v)}`); ks.sort(); return `<${s} ${ks.join(" ")}>${c.map((x) => show(x)).join("|")}`; } }
let n = 0; const nxt = () => { n += 1; return n; }; let l = [1, 2, 3];
const A: C = () => "A"; const B: C = () => "B"; let M: C = A;
print(React.createElement(A, undefined, ...l.map((x) => <B k={x} />)));

//@ cond attr
type P = { [k: string]: unknown } | {}; type C = (p: P) => string;
let log = ""; const ev = <T,>(t: T, n: string): T => { log += n; return t; };
const show = (v: unknown): string => typeIs(v, "table") ? "T" : `${v}`;
namespace React { export let created = 0; export const Fragment: C = () => "frag"; export function createElement(t: string | C, p?: P, ...c: defined[]): string { created++; let s = typeIs(t, "string") ? t : t(p ?? {}); const ks = new Array<string>(); for (const [k, v] of pairs(p ?? {})) ks.push(`${k}=${show(v)}`); ks.sort(); return `<${s} ${ks.join(" ")}>${c.map((x) => show(x)).join("|")}`; } }
let n = 0; const nxt = () => { n += 1; return n; }; let l = [1, 2, 3];
const A: C = () => "A"; const B: C = () => "B"; let M: C = A;
const c = nxt() > 0; print(<frame a={c ? n++ : 0} b={n} c={c && l.some((x) => x === n)} d={c ? <A k={n++} /> : undefined} />, n);

//@ vararg order math
type P = { [k: string]: unknown } | {}; type C = (p: P) => string;
let log = ""; const ev = <T,>(t: T, n: string): T => { log += n; return t; };
const show = (v: unknown): string => typeIs(v, "table") ? "T" : `${v}`;
namespace React { export let created = 0; export const Fragment: C = () => "frag"; export function createElement(t: string | C, p?: P, ...c: defined[]): string { created++; let s = typeIs(t, "string") ? t : t(p ?? {}); const ks = new Array<string>(); for (const [k, v] of pairs(p ?? {})) ks.push(`${k}=${show(v)}`); ks.sort(); return `<${s} ${ks.join(" ")}>${c.map((x) => show(x)).join("|")}`; } }
let n = 0; const nxt = () => { n += 1; return n; }; let l = [1, 2, 3];
const A: C = () => "A"; const B: C = () => "B"; let M: C = A;
print(math.max(n, n++, n++), math.max(l.size(), l.push(5), n), math.min(n, l.map((x) => (n -= x)).size(), n));

//@ math order 2
type P = { [k: string]: unknown } | {}; type C = (p: P) => string;
let log = ""; const ev = <T,>(t: T, n: string): T => { log += n; return t; };
const show = (v: unknown): string => typeIs(v, "table") ? "T" : `${v}`;
namespace React { export let created = 0; export const Fragment: C = () => "frag"; export function createElement(t: string | C, p?: P, ...c: defined[]): string { created++; let s = typeIs(t, "string") ? t : t(p ?? {}); const ks = new Array<string>(); for (const [k, v] of pairs(p ?? {})) ks.push(`${k}=${show(v)}`); ks.sort(); return `<${s} ${ks.join(" ")}>${c.map((x) => show(x)).join("|")}`; } }
let n = 0; const nxt = () => { n += 1; return n; }; let l = [1, 2, 3];
const A: C = () => "A"; const B: C = () => "B"; let M: C = A;
print(math.floor(l.find((x) => { n++; return x > 1; })! + n), math.abs(n - [1].map(() => n++)[0]), math.clamp(n, 0, [5].map(() => { n = 50; return 5; })[0]));

//@ math reassigned lib
type P = { [k: string]: unknown } | {}; type C = (p: P) => string;
let log = ""; const ev = <T,>(t: T, n: string): T => { log += n; return t; };
const show = (v: unknown): string => typeIs(v, "table") ? "T" : `${v}`;
namespace React { export let created = 0; export const Fragment: C = () => "frag"; export function createElement(t: string | C, p?: P, ...c: defined[]): string { created++; let s = typeIs(t, "string") ? t : t(p ?? {}); const ks = new Array<string>(); for (const [k, v] of pairs(p ?? {})) ks.push(`${k}=${show(v)}`); ks.sort(); return `<${s} ${ks.join(" ")}>${c.map((x) => show(x)).join("|")}`; } }
let n = 0; const nxt = () => { n += 1; return n; }; let l = [1, 2, 3];
const A: C = () => "A"; const B: C = () => "B"; let M: C = A;
const m = math; print(m.max(n, n++), (math as unknown as { max: (...a: number[]) => number }).max(1, n++), math["max"](n, n++));

//@ string lib order
type P = { [k: string]: unknown } | {}; type C = (p: P) => string;
let log = ""; const ev = <T,>(t: T, n: string): T => { log += n; return t; };
const show = (v: unknown): string => typeIs(v, "table") ? "T" : `${v}`;
namespace React { export let created = 0; export const Fragment: C = () => "frag"; export function createElement(t: string | C, p?: P, ...c: defined[]): string { created++; let s = typeIs(t, "string") ? t : t(p ?? {}); const ks = new Array<string>(); for (const [k, v] of pairs(p ?? {})) ks.push(`${k}=${show(v)}`); ks.sort(); return `<${s} ${ks.join(" ")}>${c.map((x) => show(x)).join("|")}`; } }
let n = 0; const nxt = () => { n += 1; return n; }; let l = [1, 2, 3];
const A: C = () => "A"; const B: C = () => "B"; let M: C = A;
let s = "ab"; print(string.rep(s, [1].map(() => { s = "z"; return 2; })[0]), string.sub(s, 1, l.map((x) => x).size()));

//@ table lib order
//= kept: `insert` and `remove` out of range are Luau's
type P = { [k: string]: unknown } | {}; type C = (p: P) => string;
let log = ""; const ev = <T,>(t: T, n: string): T => { log += n; return t; };
const show = (v: unknown): string => typeIs(v, "table") ? "T" : `${v}`;
namespace React { export let created = 0; export const Fragment: C = () => "frag"; export function createElement(t: string | C, p?: P, ...c: defined[]): string { created++; let s = typeIs(t, "string") ? t : t(p ?? {}); const ks = new Array<string>(); for (const [k, v] of pairs(p ?? {})) ks.push(`${k}=${show(v)}`); ks.sort(); return `<${s} ${ks.join(" ")}>${c.map((x) => show(x)).join("|")}`; } }
let n = 0; const nxt = () => { n += 1; return n; }; let l = [1, 2, 3];
const A: C = () => "A"; const B: C = () => "B"; let M: C = A;
l.push(l.map((x) => x).size(), l.pop()!, l.size()); l.insert(l.size(), l.shift()!); print(l.join(), l.join(l.some((x) => { l = [9]; return true; }) ? "-" : "+"));

//@ user namespace fn
type P = { [k: string]: unknown } | {}; type C = (p: P) => string;
let log = ""; const ev = <T,>(t: T, n: string): T => { log += n; return t; };
const show = (v: unknown): string => typeIs(v, "table") ? "T" : `${v}`;
namespace React { export let created = 0; export const Fragment: C = () => "frag"; export function createElement(t: string | C, p?: P, ...c: defined[]): string { created++; let s = typeIs(t, "string") ? t : t(p ?? {}); const ks = new Array<string>(); for (const [k, v] of pairs(p ?? {})) ks.push(`${k}=${show(v)}`); ks.sort(); return `<${s} ${ks.join(" ")}>${c.map((x) => show(x)).join("|")}`; } }
let n = 0; const nxt = () => { n += 1; return n; }; let l = [1, 2, 3];
const A: C = () => "A"; const B: C = () => "B"; let M: C = A;
namespace U { export function f(a: number, b: number) { return a * 10 + b; } } print(U.f(n, n++), U.f(n++, [1].map(() => n++)[0]));

//@ user obj fn swapped
type P = { [k: string]: unknown } | {}; type C = (p: P) => string;
let log = ""; const ev = <T,>(t: T, n: string): T => { log += n; return t; };
const show = (v: unknown): string => typeIs(v, "table") ? "T" : `${v}`;
namespace React { export let created = 0; export const Fragment: C = () => "frag"; export function createElement(t: string | C, p?: P, ...c: defined[]): string { created++; let s = typeIs(t, "string") ? t : t(p ?? {}); const ks = new Array<string>(); for (const [k, v] of pairs(p ?? {})) ks.push(`${k}=${show(v)}`); ks.sort(); return `<${s} ${ks.join(" ")}>${c.map((x) => show(x)).join("|")}`; } }
let n = 0; const nxt = () => { n += 1; return n; }; let l = [1, 2, 3];
const A: C = () => "A"; const B: C = () => "B"; let M: C = A;
const o = { f: (a: number) => a }; print(o.f([1].map((x) => { o.f = (a) => a + 100; return x; })[0]), o.f(1));

//@ user let fn swapped
type P = { [k: string]: unknown } | {}; type C = (p: P) => string;
let log = ""; const ev = <T,>(t: T, n: string): T => { log += n; return t; };
const show = (v: unknown): string => typeIs(v, "table") ? "T" : `${v}`;
namespace React { export let created = 0; export const Fragment: C = () => "frag"; export function createElement(t: string | C, p?: P, ...c: defined[]): string { created++; let s = typeIs(t, "string") ? t : t(p ?? {}); const ks = new Array<string>(); for (const [k, v] of pairs(p ?? {})) ks.push(`${k}=${show(v)}`); ks.sort(); return `<${s} ${ks.join(" ")}>${c.map((x) => show(x)).join("|")}`; } }
let n = 0; const nxt = () => { n += 1; return n; }; let l = [1, 2, 3];
const A: C = () => "A"; const B: C = () => "B"; let M: C = A;
let f = (a: number) => a; print(f([1].map((x) => { f = (a) => a + 100; return x; })[0]), f(1));

//@ exported let in ns
type P = { [k: string]: unknown } | {}; type C = (p: P) => string;
let log = ""; const ev = <T,>(t: T, n: string): T => { log += n; return t; };
const show = (v: unknown): string => typeIs(v, "table") ? "T" : `${v}`;
namespace React { export let created = 0; export const Fragment: C = () => "frag"; export function createElement(t: string | C, p?: P, ...c: defined[]): string { created++; let s = typeIs(t, "string") ? t : t(p ?? {}); const ks = new Array<string>(); for (const [k, v] of pairs(p ?? {})) ks.push(`${k}=${show(v)}`); ks.sort(); return `<${s} ${ks.join(" ")}>${c.map((x) => show(x)).join("|")}`; } }
let n = 0; const nxt = () => { n += 1; return n; }; let l = [1, 2, 3];
const A: C = () => "A"; const B: C = () => "B"; let M: C = A;
namespace U { export let f = (a: number) => a; } print(U.f([1].map((x) => { U.f = (a) => a + 100; return x; })[0]), U.f(1));

//@ fn decl arg
type P = { [k: string]: unknown } | {}; type C = (p: P) => string;
let log = ""; const ev = <T,>(t: T, n: string): T => { log += n; return t; };
const show = (v: unknown): string => typeIs(v, "table") ? "T" : `${v}`;
namespace React { export let created = 0; export const Fragment: C = () => "frag"; export function createElement(t: string | C, p?: P, ...c: defined[]): string { created++; let s = typeIs(t, "string") ? t : t(p ?? {}); const ks = new Array<string>(); for (const [k, v] of pairs(p ?? {})) ks.push(`${k}=${show(v)}`); ks.sort(); return `<${s} ${ks.join(" ")}>${c.map((x) => show(x)).join("|")}`; } }
let n = 0; const nxt = () => { n += 1; return n; }; let l = [1, 2, 3];
const A: C = () => "A"; const B: C = () => "B"; let M: C = A;
function f(a: number, b: number) { return a * 10 + b; } print(f(n, [1, 2].map(() => n++).size()), f([1].map(() => n++)[0], n));

//@ method swapped
type P = { [k: string]: unknown } | {}; type C = (p: P) => string;
let log = ""; const ev = <T,>(t: T, n: string): T => { log += n; return t; };
const show = (v: unknown): string => typeIs(v, "table") ? "T" : `${v}`;
namespace React { export let created = 0; export const Fragment: C = () => "frag"; export function createElement(t: string | C, p?: P, ...c: defined[]): string { created++; let s = typeIs(t, "string") ? t : t(p ?? {}); const ks = new Array<string>(); for (const [k, v] of pairs(p ?? {})) ks.push(`${k}=${show(v)}`); ks.sort(); return `<${s} ${ks.join(" ")}>${c.map((x) => show(x)).join("|")}`; } }
let n = 0; const nxt = () => { n += 1; return n; }; let l = [1, 2, 3];
const A: C = () => "A"; const B: C = () => "B"; let M: C = A;
class K { v = 1; m(a: number) { return a + this.v; } } let k = new K(); print(k.m([1].map((x) => { k = new K(); k.v = 50; return x; })[0]), k.m(1));

//@ component in object
type P = { [k: string]: unknown } | {}; type C = (p: P) => string;
let log = ""; const ev = <T,>(t: T, n: string): T => { log += n; return t; };
const show = (v: unknown): string => typeIs(v, "table") ? "T" : `${v}`;
namespace React { export let created = 0; export const Fragment: C = () => "frag"; export function createElement(t: string | C, p?: P, ...c: defined[]): string { created++; let s = typeIs(t, "string") ? t : t(p ?? {}); const ks = new Array<string>(); for (const [k, v] of pairs(p ?? {})) ks.push(`${k}=${show(v)}`); ks.sort(); return `<${s} ${ks.join(" ")}>${c.map((x) => show(x)).join("|")}`; } }
let n = 0; const nxt = () => { n += 1; return n; }; let l = [1, 2, 3];
const A: C = () => "A"; const B: C = () => "B"; let M: C = A;
const o = { C: A }; print(<o.C a={[1].map((x) => { o.C = B; return x; })[0]} />, <o.C />);

//@ component in this
type P = { [k: string]: unknown } | {}; type C = (p: P) => string;
let log = ""; const ev = <T,>(t: T, n: string): T => { log += n; return t; };
const show = (v: unknown): string => typeIs(v, "table") ? "T" : `${v}`;
namespace React { export let created = 0; export const Fragment: C = () => "frag"; export function createElement(t: string | C, p?: P, ...c: defined[]): string { created++; let s = typeIs(t, "string") ? t : t(p ?? {}); const ks = new Array<string>(); for (const [k, v] of pairs(p ?? {})) ks.push(`${k}=${show(v)}`); ks.sort(); return `<${s} ${ks.join(" ")}>${c.map((x) => show(x)).join("|")}`; } }
let n = 0; const nxt = () => { n += 1; return n; }; let l = [1, 2, 3];
const A: C = () => "A"; const B: C = () => "B"; let M: C = A;
class K { C: C = A; r() { return <this.C a={[1].map((x) => { this.C = B; return x; })[0]} />; } } print(new K().r());

//@ component Inner
//= fixed: `<_Inner />` is the component, not an element of that name
type P = { [k: string]: unknown } | {}; type C = (p: P) => string;
let log = ""; const ev = <T,>(t: T, n: string): T => { log += n; return t; };
const show = (v: unknown): string => typeIs(v, "table") ? "T" : `${v}`;
namespace React { export let created = 0; export const Fragment: C = () => "frag"; export function createElement(t: string | C, p?: P, ...c: defined[]): string { created++; let s = typeIs(t, "string") ? t : t(p ?? {}); const ks = new Array<string>(); for (const [k, v] of pairs(p ?? {})) ks.push(`${k}=${show(v)}`); ks.sort(); return `<${s} ${ks.join(" ")}>${c.map((x) => show(x)).join("|")}`; } }
let n = 0; const nxt = () => { n += 1; return n; }; let l = [1, 2, 3];
const A: C = () => "A"; const B: C = () => "B"; let M: C = A;
const _Inner: C = () => "inner"; print(<_Inner a={n++} />, <_Inner><_Inner /></_Inner>);

//@ component $ and text
type P = { [k: string]: unknown } | {}; type C = (p: P) => string;
let log = ""; const ev = <T,>(t: T, n: string): T => { log += n; return t; };
const show = (v: unknown): string => typeIs(v, "table") ? "T" : `${v}`;
namespace React { export let created = 0; export const Fragment: C = () => "frag"; export function createElement(t: string | C, p?: P, ...c: defined[]): string { created++; let s = typeIs(t, "string") ? t : t(p ?? {}); const ks = new Array<string>(); for (const [k, v] of pairs(p ?? {})) ks.push(`${k}=${show(v)}`); ks.sort(); return `<${s} ${ks.join(" ")}>${c.map((x) => show(x)).join("|")}`; } }
let n = 0; const nxt = () => { n += 1; return n; }; let l = [1, 2, 3];
const A: C = () => "A"; const B: C = () => "B"; let M: C = A;
print(<frame>  a b
   c  {" x "} &amp; &#x41; &lt; \n "q" </frame>, <frame a="x\n&quot;y" b='"z"' c="é\" />);

//@ text backslash newline
type P = { [k: string]: unknown } | {}; type C = (p: P) => string;
let log = ""; const ev = <T,>(t: T, n: string): T => { log += n; return t; };
const show = (v: unknown): string => typeIs(v, "table") ? "T" : `${v}`;
namespace React { export let created = 0; export const Fragment: C = () => "frag"; export function createElement(t: string | C, p?: P, ...c: defined[]): string { created++; let s = typeIs(t, "string") ? t : t(p ?? {}); const ks = new Array<string>(); for (const [k, v] of pairs(p ?? {})) ks.push(`${k}=${show(v)}`); ks.sort(); return `<${s} ${ks.join(" ")}>${c.map((x) => show(x)).join("|")}`; } }
let n = 0; const nxt = () => { n += 1; return n; }; let l = [1, 2, 3];
const A: C = () => "A"; const B: C = () => "B"; let M: C = A;
print(<frame a="l1
l2" b="[[x]]\" >{"\\"}\</frame>);

//@ React created count
type P = { [k: string]: unknown } | {}; type C = (p: P) => string;
let log = ""; const ev = <T,>(t: T, n: string): T => { log += n; return t; };
const show = (v: unknown): string => typeIs(v, "table") ? "T" : `${v}`;
namespace React { export let created = 0; export const Fragment: C = () => "frag"; export function createElement(t: string | C, p?: P, ...c: defined[]): string { created++; let s = typeIs(t, "string") ? t : t(p ?? {}); const ks = new Array<string>(); for (const [k, v] of pairs(p ?? {})) ks.push(`${k}=${show(v)}`); ks.sort(); return `<${s} ${ks.join(" ")}>${c.map((x) => show(x)).join("|")}`; } }
let n = 0; const nxt = () => { n += 1; return n; }; let l = [1, 2, 3];
const A: C = () => "A"; const B: C = () => "B"; let M: C = A;
const before = React.created; print(<A>{React.created}<B />{React.created}</A>, React.created - before);

//@ key spread child array
type P = { [k: string]: unknown } | {}; type C = (p: P) => string;
let log = ""; const ev = <T,>(t: T, n: string): T => { log += n; return t; };
const show = (v: unknown): string => typeIs(v, "table") ? "T" : `${v}`;
namespace React { export let created = 0; export const Fragment: C = () => "frag"; export function createElement(t: string | C, p?: P, ...c: defined[]): string { created++; let s = typeIs(t, "string") ? t : t(p ?? {}); const ks = new Array<string>(); for (const [k, v] of pairs(p ?? {})) ks.push(`${k}=${show(v)}`); ks.sort(); return `<${s} ${ks.join(" ")}>${c.map((x) => show(x)).join("|")}`; } }
let n = 0; const nxt = () => { n += 1; return n; }; let l = [1, 2, 3];
const A: C = () => "A"; const B: C = () => "B"; let M: C = A;
const kids = l.map((x, i) => <A k={x * i} />); print(<frame>{kids.size()}{[...kids, <B />].size()}{...kids}</frame>);

//@ callback in jsx attr closure
type P = { [k: string]: unknown } | {}; type C = (p: P) => string;
let log = ""; const ev = <T,>(t: T, n: string): T => { log += n; return t; };
const show = (v: unknown): string => typeIs(v, "table") ? "T" : `${v}`;
namespace React { export let created = 0; export const Fragment: C = () => "frag"; export function createElement(t: string | C, p?: P, ...c: defined[]): string { created++; let s = typeIs(t, "string") ? t : t(p ?? {}); const ks = new Array<string>(); for (const [k, v] of pairs(p ?? {})) ks.push(`${k}=${show(v)}`); ks.sort(); return `<${s} ${ks.join(" ")}>${c.map((x) => show(x)).join("|")}`; } }
let n = 0; const nxt = () => { n += 1; return n; }; let l = [1, 2, 3];
const A: C = () => "A"; const B: C = () => "B"; let M: C = A;
const cbs = new Array<() => number>(); const mk = (f: () => number) => { cbs.push(f); return 1; }; print(<frame>{l.map((x, i) => <A a={mk(() => x * 10 + i)} />).size()}</frame>, cbs.map((f) => f()).join());

//@ ternary children
type P = { [k: string]: unknown } | {}; type C = (p: P) => string;
let log = ""; const ev = <T,>(t: T, n: string): T => { log += n; return t; };
const show = (v: unknown): string => typeIs(v, "table") ? "T" : `${v}`;
namespace React { export let created = 0; export const Fragment: C = () => "frag"; export function createElement(t: string | C, p?: P, ...c: defined[]): string { created++; let s = typeIs(t, "string") ? t : t(p ?? {}); const ks = new Array<string>(); for (const [k, v] of pairs(p ?? {})) ks.push(`${k}=${show(v)}`); ks.sort(); return `<${s} ${ks.join(" ")}>${c.map((x) => show(x)).join("|")}`; } }
let n = 0; const nxt = () => { n += 1; return n; }; let l = [1, 2, 3];
const A: C = () => "A"; const B: C = () => "B"; let M: C = A;
print(<frame>{n > 5 ? <A /> : l.map((x) => <B k={x} />)[1]}{n === 0 && <A x={n++} />}{n}</frame>);

//@ spread props clone
type P = { [k: string]: unknown } | {}; type C = (p: P) => string;
let log = ""; const ev = <T,>(t: T, n: string): T => { log += n; return t; };
const show = (v: unknown): string => typeIs(v, "table") ? "T" : `${v}`;
namespace React { export let created = 0; export const Fragment: C = () => "frag"; export function createElement(t: string | C, p?: P, ...c: defined[]): string { created++; let s = typeIs(t, "string") ? t : t(p ?? {}); const ks = new Array<string>(); for (const [k, v] of pairs(p ?? {})) ks.push(`${k}=${show(v)}`); ks.sort(); return `<${s} ${ks.join(" ")}>${c.map((x) => show(x)).join("|")}`; } }
let n = 0; const nxt = () => { n += 1; return n; }; let l = [1, 2, 3];
const A: C = () => "A"; const B: C = () => "B"; let M: C = A;
const p: { [k: string]: unknown } = { a: 1 }; print(<A {...p} />, <A {...p} {...{ b: n++ }} />, <A {...p} a={(p.a = 5, n)} />, p.a);

//@ random 39
//= fixed: a callback that adds to the list only sees the values that were there at the start
type C = (p: { [k: string]: unknown } | {}) => string;
const show = (v: unknown): string => `${v}`;
namespace React { export const Fragment: C = () => "frag"; export function createElement(t: string | C, p?: { [k: string]: unknown }, ...c: defined[]): string { const ks = new Array<string>(); for (const [k, v] of pairs(p ?? {})) ks.push(`${k}=${show(v)}`); ks.sort(); return `<${typeIs(t, "string") ? t : t(p ?? {})} ${ks.join(" ")}>${c.map((x) => show(x)).join("|")}`; } }
let n = 0, m = 0; let l = [1, 2, 3]; let o: { x: number; f: (a: number) => number } = { x: 1, f: (a) => a + 1 }; const K = 4;
const A: C = () => "A"; const o2 = { l: [4, 5], C: A };
const gx = () => o.x + n; const gl = () => { n++; return [n, m]; }; const bump = () => { m += 3; o.x += 1; return m; };
const sum = (q: readonly number[]) => { let s = 0; for (const e of q) s = (s * 7 + e) % 100003; return s; };
const f3 = (a: number, b: number, c: number) => { n++; return (a * 100 + b * 10 + c) % 100003; }; const so = (q: { a: number; b: number; c: number }) => (q.a * 9 + q.b * 5 + q.c) % 100003;
const st = (s: string) => { let h = 0; for (let i = 1; i <= s.size(); i++) h = (h * 31 + string.byte(s, i)[0]) % 100003; return h; };
const ob = (a: number) => ({ m(b: number) { return (a * 3 + b) % 100003; } }); const tg = (s: TemplateStringsArray, a: number, b: number) => (a * 13 + b) % 100003;
n = 0; m = 1; l = [1, 2, 3]; o = { x: 1, f: (a) => a + 1 }; o2.l = [4, 5]; { const r0 = l.findIndex((x0) => tg`a${m}b${o.f(n++)}` % 2 === 0); print("0", r0, n % 100003, m % 100003, o.x % 100003, l.size()); }
n = 1; m = 1; l = [1, 2, 3]; o = { x: 1, f: (a) => a + 1 }; o2.l = [4, 5]; { const r1 = st(<><A z={1} />{f3(st(<o2.C a={st(<o2.C a={++m}>{n++}</o2.C>)}>{([...l, 1].find((x1, i2) => o.x++ % 2 === 0) ?? l.size())}</o2.C>), f3(...([bump(), (n += 2), (n += 2)] as [number, number, number])), ([...l].some((x3, i4) => o.x++ > ++m) ? (o2.l.find((x5, i6) => o.x++ > o.x++) ?? ++m) : ++m))}{ob(o.f(bump())).m([...l].findIndex((x7) => { o.x = 7; return (o.x++ > 3 || l[0] > 5); }))}</>); print("1", r1, n % 100003, m % 100003, o.x % 100003, l.size()); }
n = 0; m = 1; l = [1, 2, 3]; o = { x: 1, f: (a) => a + 1 }; o2.l = [4, 5]; { const r2 = (f3((l.size() < 7 ? l.push(3) : 0), math.max((l.size() < 7 ? l.push(3) : 0), (l.size() < 7 ? l.push(3) : 0), (l.size() < 7 ? l.push(3) : 0)), ([l.size(), ++m].every((x8, i9) => o.x++ % 2 === 0) ? (l.size() < 7 ? l.push(3) : 0) : 0)) % 2 === 0 ? (l.every((x10) => (f3(o.x++, x10, n++) > 3 || st(<><A z={1} />{bump()}{o.x++}</>) > 5)) ? (o2.l.find((x11) => { const c12 = o.x++; n += c12; return !(l[0] < 4); }) ?? sum([o.x++, bump()].map((w) => w))) : 0) : sum([sum([...l]), st(`${(l.size() < 7 ? l.push(3) : 0)}|${(n += 2)}|${K}`), ([o.f(1), ...l].every((x13, i14) => (n += 2) % 2 === 0) ? (n += 2) : 0)])); print("2", r2, n % 100003, m % 100003, o.x % 100003, l.size()); }
n = 0; m = 1; l = [1, 2, 3]; o = { x: 1, f: (a) => a + 1 }; o2.l = [4, 5]; { const r3 = st(<frame a={f3(...([st(React.createElement("a", { a: n++, b: bump() }, n++, n++)), so({ a: n++, b: (n += 2), c: bump() }), sum(o2.l.map((x15) => { l = [n++, 2]; return n++; }))] as [number, number, number]))} b={(!((l.size() < 7 ? l.push(3) : 0) < 4) ? (n += 2) : bump())}>{[([(l.map((x16, i17) => o.f(1)).some((x18) => { o = { x: 3, f: (q) => q + 5 }; return (o.x++ > 3 || 2 > 5); }) ? n++ : bump()), l.findIndex((x19, i20) => 1 % 2 === 0)].some((x21) => { const c22 = (o.x > ++m ? l[0] : bump()); n += c22; return st(`${bump()}|${x21}|${(n += 2)}`) % 2 === 0; }) ? (!((n += 2) < 4) ? ++m : 2) : l.filter((x23, i24) => (bump() > 3 ? K > 5 : x23 > 1)).findIndex((x25) => bump() > o.x++)), st(`${[...l].findIndex((x26, i27) => (++m > 3 || o.f(1) > 5))}|${st(<A a={o.x} b={o.x++} {...{ c: bump() }} d={1}>{++m}{n++}<frame q={2} /></A>)}|${o.f((!((n += 2) < 4) ? l[0] : 2))}`)].map((z28) => <A k={z28} />).size()}{so({ a: (n++ % 2 === 0 ? ((o.f(1) > 3 ? o.x++ > 5 : ++m > 1) ? 1 : bump()) : l.size()), b: st(`${++m}|${(l.size() < 7 ? l.push(3) : 0)}|${(l.size() < 7 ? l.push(3) : 0)}`), c: sum([++m, (n += 2), m]) })}</frame>); print("3", r3, n % 100003, m % 100003, o.x % 100003, l.size()); }
n = 0; m = 1; l = [1, 2, 3]; o = { x: 1, f: (a) => a + 1 }; o2.l = [4, 5]; { const r4 = ([st(<o2.C a={(l.every((x29, i30) => ++m % 2 === 0) ? n++ : 0)}>{so({ a: st(React.createElement("a", { a: m, b: n }, (n += 2), ++m)), b: l.map(() => n).findIndex((x32, i33) => n++ > bump()), c: o.f(1) })}</o2.C>), f3(sum(o2.l), o.f(o.x++), math.max(math.min(++m, o.x++), math.min(o.x++, (l.size() < 7 ? l.push(3) : 0)), (n += 2)))].some((x34) => { if (!(([...l].every((x35) => !(n++ < 4)) ? math.max(x34, ++m, n++) : 0) < 4)) m++; return f3(...([((n += 2) * 1 - (l.size() < 7 ? l.push(3) : 0)), ++m, sum([++m, ++m, (n += 2)])] as [number, number, number])) > sum([sum([K, ...l].filter((x36, i37) => ((l.size() < 7 ? l.push(3) : 0) > 3 ? bump() > 5 : ++m > 1))), K, x34]); }) ? st(<frame a={math.min((n += 2), sum([...l]))} b={math.max((gl().every((x38) => (l.size() < 7 ? l.push(3) : 0) % 2 === 0) ? ++m : 0), so({ a: n++, b: (l.size() < 7 ? l.push(3) : 0), c: ++m }), o.x++)}>{[...l].map((z39) => <A k={z39} />).size()}{([st(<><A z={1} />{(l.size() < 7 ? l.push(3) : 0)}{7}</>), ...l].some((x40) => bump() % 2 === 0) ? K : st(<frame a={bump()} b={l[0]}>{[...l, ...[bump()], (l.size() < 7 ? l.push(3) : 0)].map((z41) => <A k={z41} />).size()}{l[0]}</frame>))}</frame>) : f3(...([(n += 2), sum([m, l[0], (n += 2)]), ++m] as [number, number, number]))); print("4", r4, n % 100003, m % 100003, o.x % 100003, l.size()); }
n = 3; m = 1; l = [1, 2, 3]; o = { x: 1, f: (a) => a + 1 }; o2.l = [4, 5]; { const r5 = sum([st(<o2.C a={st(<o2.C a={o.x++}>{(n += 2)}</o2.C>)}>{st(<frame a={bump()} b={bump()}>{[...l].map((z42) => <A k={z42} />).size()}{bump()}</frame>)}</o2.C>), tg`a${math.min((l.map((x43) => { o.x = ++m; return bump(); }).find((x44) => { o.x = (l.size() < 7 ? l.push(3) : 0); return (n++ > 3 ? o.x++ > 5 : o.x++ > 1); }) ?? bump()), ob(l[0]).m((n += 2)))}b${sum([...l].filter((x45, i46) => !(++m < 4)))}`].map((w) => w)); print("5", r5, n % 100003, m % 100003, o.x % 100003, l.size()); }
n = 0; m = 1; l = [1, 2, 3]; o = { x: 1, f: (a) => a + 1 }; o2.l = [4, 5]; { const r6 = (st(<frame a={(l.some((x47, i48) => ((n += 2) > 3 ? o.x++ > 5 : n++ > 1)) ? st(<o2.C a={++m}>{n++}</o2.C>) : sum([(n += 2), bump(), m]))} b={sum([++m, (n += 2), ++m])}>{gl().map((z49) => <A k={z49} />).size()}{sum(l.map((x50, i51) => bump()))}</frame>) * f3(st(<o2.C a={math.min(o.x++, ++m)}>{st(`${(l.size() < 7 ? l.push(3) : 0)}|${(n += 2)}|${m}`)}</o2.C>), math.min(st(<o2.C a={n}>{n++}</o2.C>), m), (l.map(() => ++m).some((x53, i54) => !(o.x < 4)) ? st(<A a={n++} b={(n += 2)} {...{ c: K }} d={o.x++}>{m}{bump()}<frame q={o.x++} /></A>) : ob((l.size() < 7 ? l.push(3) : 0)).m(m))) - math.max(tg`a${7}b${l.size()}`, o.f((n += 2)), o.x)); print("6", r6, n % 100003, m % 100003, o.x % 100003, l.size()); }
n = 0; m = 1; l = [1, 2, 3]; o = { x: 1, f: (a) => a + 1 }; o2.l = [4, 5]; { const r7 = st(React.createElement("a", { a: ob(([...l, ...[o.f(1)], (n += 2)].find((x55, i56) => !(x55 < 4)) ?? 2)).m(o.x++), b: sum([bump(), ...l]) }, f3(bump(), bump(), (l.size() < 7 ? l.push(3) : 0)), math.max((n += 2), f3(...([(l.size() < 7 ? l.push(3) : 0), (n += 2), bump()] as [number, number, number])), (n += 2)))); print("7", r7, n % 100003, m % 100003, o.x % 100003, l.size()); }
n = 3; m = 1; l = [1, 2, 3]; o = { x: 1, f: (a) => a + 1 }; o2.l = [4, 5]; { const r8 = sum([sum(l.map(() => gx())), sum([math.min(([n, ...l].some((x58) => (l.size() > 3 ? bump() > 5 : o.x++ > 1)) ? (l.size() < 7 ? l.push(3) : 0) : m), st(<A a={++m} b={2} {...{ c: 7 }} d={bump()}>{n++}{(l.size() < 7 ? l.push(3) : 0)}<frame q={(n += 2)} /></A>)), st(React.createElement("a", { a: (l.size() < 7 ? l.push(3) : 0), b: bump() }, st(<o2.C a={++m}>{(l.size() < 7 ? l.push(3) : 0)}</o2.C>), o.x++))].map((w) => w))].map((w) => w)); print("8", r8, n % 100003, m % 100003, o.x % 100003, l.size()); }
n = 3; m = 1; l = [1, 2, 3]; o = { x: 1, f: (a) => a + 1 }; o2.l = [4, 5]; { const r9 = math.min(st(React.createElement("a", { a: o.x++, b: sum(l.map((x59, i60) => ++m).map((x61) => { n += o.x++; return (n += 2); })) }, (n += 2), n++)), sum([sum(o2.l.map((x62) => { const c63 = 1; n += c63; return ++m; })), st(<><A z={1} />{bump()}{bump()}</>), (l.some((x64) => (n > 3 ? ++m > 5 : bump() > 1)) ? o.x++ : st(<frame a={o.x++} b={o.x++}>{gl().map((z65) => <A k={z65} />).size()}{(n += 2)}</frame>))])); print("9", r9, n % 100003, m % 100003, o.x % 100003, l.size()); }
n = 3; m = 1; l = [1, 2, 3]; o = { x: 1, f: (a) => a + 1 }; o2.l = [4, 5]; { const r10 = ob(([...l, sum([(l.size() < 7 ? l.push(3) : 0), ++m].map((w) => w))].find((x66) => m % 2 === 0) ?? sum([n++, o.x++].map((w) => w)))).m(sum([...l])); print("10", r10, n % 100003, m % 100003, o.x % 100003, l.size()); }
n = 0; m = 1; l = [1, 2, 3]; o = { x: 1, f: (a) => a + 1 }; o2.l = [4, 5]; { const r11 = sum([math.max(sum([bump(), (n += 2), (n += 2)]), (l.find((x67) => ((n += 2) > 3 || 1 > 5)) ?? (l.size() < 7 ? l.push(3) : 0)), st(React.createElement("a", { a: gx(), b: ++m }, n++, bump()))), sum([...l].map((x68) => { o = { x: 3, f: (q) => q + 5 }; return o.x++; }))].map(() => sum([(bump() * (n += 2) - 2), (n += 2)].map((w) => w)))); print("11", r11, n % 100003, m % 100003, o.x % 100003, l.size()); }
n = 2; m = 1; l = [1, 2, 3]; o = { x: 1, f: (a) => a + 1 }; o2.l = [4, 5]; { const r12 = (!(st(`${ob((n += 2)).m((l.size() < 7 ? l.push(3) : 0))}|${++m}|${o.x++}`) < 4) ? sum([...l, sum(l)]) : st(<><A z={1} />{st(<frame a={l.size()} b={(l.size() < 7 ? l.push(3) : 0)}>{[...l, (l.size() < 7 ? l.push(3) : 0)].map((z70) => <A k={z70} />).size()}{bump()}</frame>)}{f3(st(<A a={n++} b={++m} {...{ c: (n += 2) }} d={++m}>{bump()}{o.x++}<frame q={++m} /></A>), (n += 2), o.f(++m))}</>)); print("12", r12, n % 100003, m % 100003, o.x % 100003, l.size()); }
n = 2; m = 1; l = [1, 2, 3]; o = { x: 1, f: (a) => a + 1 }; o2.l = [4, 5]; { const r13 = ob(ob(bump()).m((n += 2))).m(sum([st(<o2.C a={bump()}>{o.f(1)}</o2.C>), ...l].filter((x71) => so({ a: x71, b: (l.size() < 7 ? l.push(3) : 0), c: l[0] }) % 2 === 0))); print("13", r13, n % 100003, m % 100003, o.x % 100003, l.size()); }
n = 1; m = 1; l = [1, 2, 3]; o = { x: 1, f: (a) => a + 1 }; o2.l = [4, 5]; { const r14 = math.min((st(<o2.C a={n++}>{7}</o2.C>) * ++m - ++m), sum([math.min(o.x++, m), ++m, f3(...([bump(), ++m, ++m] as [number, number, number]))])); print("14", r14, n % 100003, m % 100003, o.x % 100003, l.size()); }
n = 3; m = 1; l = [1, 2, 3]; o = { x: 1, f: (a) => a + 1 }; o2.l = [4, 5]; { const r15 = sum(gl().map((x72, i73) => st(`${7}|${math.max(o.x, bump(), 2)}|${++m}`))); print("15", r15, n % 100003, m % 100003, o.x % 100003, l.size()); }
n = 0; m = 1; l = [1, 2, 3]; o = { x: 1, f: (a) => a + 1 }; o2.l = [4, 5]; { const r16 = sum(l.map((x74) => { o.x = o.f(bump()); return (n++ * o.x++ - (n += 2)); })); print("16", r16, n % 100003, m % 100003, o.x % 100003, l.size()); }
n = 1; m = 1; l = [1, 2, 3]; o = { x: 1, f: (a) => a + 1 }; o2.l = [4, 5]; { const r17 = st(<A a={math.max((l.size() < 7 ? l.push(3) : 0), math.min(n++, 7), st(<frame a={(n += 2)} b={n++}>{o2.l.map((z75) => <A k={z75} />).size()}{l.size()}</frame>))} b={sum([...l, math.min(n++, o.x++)].filter((x76, i77) => (f3(...([n++, n, (n += 2)] as [number, number, number])) > 3 ? st(<o2.C a={x76}>{++m}</o2.C>) > 5 : tg`a${o.x++}b${++m}` > 1)))} {...{ c: tg`a${o.x++}b${bump()}` }} d={sum(l.map(() => (l.size() < 7 ? l.push(3) : 0)))}>{st(<frame a={o.x++} b={bump()}>{o2.l.map((z79) => <A k={z79} />).size()}{(n += 2)}</frame>)}{(l.filter((x80, i81) => (++m > 3 || ++m > 5)).find((x82, i83) => i83 % 2 === 0) ?? K)}<frame q={sum([((m > 3 ? l.size() > 5 : (n += 2) > 1) ? o.x : ++m), tg`a${(o.x * 7 - ++m)}b${1}`, st(<frame a={(n += 2)} b={(n += 2)}>{[(n += 2), ...l].map((z84) => <A k={z84} />).size()}{++m}</frame>)])} /></A>); print("17", r17, n % 100003, m % 100003, o.x % 100003, l.size()); }
n = 0; m = 1; l = [1, 2, 3]; o = { x: 1, f: (a) => a + 1 }; o2.l = [4, 5]; { const r18 = f3(...([f3(...([sum([sum([++m, (l.size() < 7 ? l.push(3) : 0)].map((w) => w)), st(<o2.C a={(l.size() < 7 ? l.push(3) : 0)}>{o.x++}</o2.C>)].map((w) => w)), so({ a: gx(), b: n++, c: n++ }), so({ a: bump(), b: ++m, c: n++ })] as [number, number, number])), (st(React.createElement("a", { a: (n += 2), b: (l.size() < 7 ? l.push(3) : 0) }, o.x++, (l.size() < 7 ? l.push(3) : 0))) + ob(++m).m((l.size() < 7 ? l.push(3) : 0))), f3(...([st(<A a={++m} b={(l.size() < 7 ? l.push(3) : 0)} {...{ c: ++m }} d={(l.size() < 7 ? l.push(3) : 0)}>{(n += 2)}{++m}<frame q={(l.size() < 7 ? l.push(3) : 0)} /></A>), st(<o2.C a={l[0]}>{K}</o2.C>), (l.size() < 7 ? l.push(3) : 0)] as [number, number, number]))] as [number, number, number])); print("18", r18, n % 100003, m % 100003, o.x % 100003, l.size()); }
n = 1; m = 1; l = [1, 2, 3]; o = { x: 1, f: (a) => a + 1 }; o2.l = [4, 5]; { const r19 = math.min(st(<frame a={sum(o2.l)} b={++m}>{l.map((x85, i86) => x85).map((z87) => <A k={z87} />).size()}{(l.size() < 7 ? l.push(3) : 0)}</frame>), sum([...l].map((x88) => sum(gl().filter((x89, i90) => bump() > n++))))); print("19", r19, n % 100003, m % 100003, o.x % 100003, l.size()); }
n = 2; m = 1; l = [1, 2, 3]; o = { x: 1, f: (a) => a + 1 }; o2.l = [4, 5]; { const r20 = so({ a: st(<o2.C a={o.f(++m)}>{(gl().find((x91) => (l.size() < 7 ? l.push(3) : 0) > 1) ?? st(<><A z={1} />{bump()}{++m}</>))}</o2.C>), b: l.filter((x92) => { l = [bump(), 2]; return (n++ > 3 || o.x++ > 5); }).findIndex((x93) => { o = { x: 3, f: (q) => q + 5 }; return n++ > o.x++; }), c: o.f(st(<><A z={1} />{bump()}{o.x++}</>)) }); print("20", r20, n % 100003, m % 100003, o.x % 100003, l.size()); }
n = 0; m = 1; l = [1, 2, 3]; o = { x: 1, f: (a) => a + 1 }; o2.l = [4, 5]; { const r21 = sum([f3(f3(...([((n += 2) * (l.size() < 7 ? l.push(3) : 0) - n), bump(), 7] as [number, number, number])), (o2.l.every((x94) => { if (o.x % 2 === 0) m++; return !(2 < 4); }) ? bump() : 0), sum(l.filter((x95) => l[0] > (l.size() < 7 ? l.push(3) : 0)))), ...l].filter((x96, i97) => st(<A a={bump()} b={tg`a${(n += 2)}b${n++}`} {...{ c: sum([n++, gx()].map((w) => w)) }} d={n++}>{f3(o.x++, (n += 2), (n += 2))}{sum(gl().map((x98) => { const c99 = ++m; n += c99; return i97; }))}<frame q={st(`${(l.size() < 7 ? l.push(3) : 0)}|${(n += 2)}|${(l.size() < 7 ? l.push(3) : 0)}`)} /></A>) % 2 === 0)); print("21", r21, n % 100003, m % 100003, o.x % 100003, l.size()); }
n = 1; m = 1; l = [1, 2, 3]; o = { x: 1, f: (a) => a + 1 }; o2.l = [4, 5]; { const r22 = ob(st(<><A z={1} />{sum([(n += 2), bump(), n])}{(o2.l.every((x100, i101) => bump() > i101) ? math.max(K, o.x++, bump()) : 0)}</>)).m(math.min(tg`a${n}b${(n += 2)}`, (n += 2))); print("22", r22, n % 100003, m % 100003, o.x % 100003, l.size()); }
n = 1; m = 1; l = [1, 2, 3]; o = { x: 1, f: (a) => a + 1 }; o2.l = [4, 5]; { const r23 = ob((sum([(l.size() < 7 ? l.push(3) : 0), n++].map((w) => w)) + (o.x++ + (l.size() < 7 ? l.push(3) : 0)))).m((st(<frame a={n} b={n++}>{gl().map((z102) => <A k={z102} />).size()}{l.size()}</frame>) + o.f((n += 2)))); print("23", r23, n % 100003, m % 100003, o.x % 100003, l.size()); }
n = 3; m = 1; l = [1, 2, 3]; o = { x: 1, f: (a) => a + 1 }; o2.l = [4, 5]; { const r24 = (math.max((o2.l.some((x103) => { if (((l.size() < 7 ? l.push(3) : 0) > 3 ? bump() > 5 : 2 > 1)) m++; return ((l.size() < 7 ? l.push(3) : 0) > 3 || (n += 2) > 5); }) ? m : ++m), [7, o.x++].findIndex((x104) => { const c105 = (n += 2); n += c105; return ((n += 2) > 3 || (n += 2) > 5); }), (n += 2)) + sum([(l.size() < 7 ? l.push(3) : 0), o.x++, bump()])); print("24", r24, n % 100003, m % 100003, o.x % 100003, l.size()); }
n = 0; m = 1; l = [1, 2, 3]; o = { x: 1, f: (a) => a + 1 }; o2.l = [4, 5]; { const r25 = o.f(sum([st(React.createElement("a", { a: 1, b: o.x++ }, o.x, (n += 2))), bump(), l.findIndex((x106) => { n += o.f(1); return ((n += 2) > 3 || (l.size() < 7 ? l.push(3) : 0) > 5); })])); print("25", r25, n % 100003, m % 100003, o.x % 100003, l.size()); }
n = 0; m = 1; l = [1, 2, 3]; o = { x: 1, f: (a) => a + 1 }; o2.l = [4, 5]; { const r26 = sum([...l].filter((x107) => { const c108 = so({ a: (n += 2), b: o.x++, c: (++m * n++ - (n += 2)) }); n += c108; return !(sum(o2.l.filter((x109, i110) => (n++ > 3 || o.x++ > 5))) < 4); })); print("26", r26, n % 100003, m % 100003, o.x % 100003, l.size()); }
n = 1; m = 1; l = [1, 2, 3]; o = { x: 1, f: (a) => a + 1 }; o2.l = [4, 5]; { const r27 = f3(sum(l.filter((x111, i112) => !(7 < 4)).filter((x113) => !(o.x++ < 4))), tg`a${n++}b${tg`a${(n += 2)}b${bump()}`}`, (st(`${(n += 2)}|${(n += 2)}|${++m}`) * 7 - tg`a${(n += 2)}b${n++}`)); print("27", r27, n % 100003, m % 100003, o.x % 100003, l.size()); }
n = 1; m = 1; l = [1, 2, 3]; o = { x: 1, f: (a) => a + 1 }; o2.l = [4, 5]; { const r28 = ob(f3(st(<frame a={(l.size() < 7 ? l.push(3) : 0)} b={bump()}>{[(n += 2), bump()].map((z114) => <A k={z114} />).size()}{n++}</frame>), n++, n)).m(st(`${math.min(n++, n++)}|${(n += 2)}|${sum([(l.size() < 7 ? l.push(3) : 0), bump(), l[0]])}`)); print("28", r28, n % 100003, m % 100003, o.x % 100003, l.size()); }
n = 3; m = 1; l = [1, 2, 3]; o = { x: 1, f: (a) => a + 1 }; o2.l = [4, 5]; { const r29 = st(React.createElement("a", { a: math.max(([...l].some((x115) => { l = [o.x++, 2]; return (n++ > 3 || ++m > 5); }) ? o.x++ : 2), n++, o.x++), b: math.max(st(<><A z={1} />{(n += 2)}{n++}</>), n, l[0]) }, o.f(sum([...l, gx()].filter((x116) => (n++ > 3 || (l.size() < 7 ? l.push(3) : 0) > 5)))), ((l.map(() => (l.size() < 7 ? l.push(3) : 0)).find((x118) => x118 > n++) ?? n++) + o.f(f3(...([1, n++, 1] as [number, number, number])))))); print("29", r29, n % 100003, m % 100003, o.x % 100003, l.size()); }

//@ random 40
//= fixed: a callback that adds to the list only sees the values that were there at the start
type C = (p: { [k: string]: unknown } | {}) => string;
const _length = (v: unknown): string => `${v}`;
namespace React { export const Fragment: C = () => "frag"; export function createElement(t: string | C, p?: { [k: string]: unknown }, ...c: defined[]): string { const ks = new Array<string>(); for (const [k, v] of pairs(p ?? {})) ks.push(`${k}=${_length(v)}`); ks.sort(); return `<${typeIs(t, "string") ? t : t(p ?? {})} ${ks.join(" ")}>${c.map((x) => _length(x)).join("|")}`; } }
let _attributes = 0, _object = 0; let _v = [1, 2, 3]; let _original_1_2: { x: number; f: (a: number) => number } = { x: 1, f: (a) => a + 1 }; const _condition = 4;
const A: C = () => "A"; const o2 = { l: [4, 5], C: A };
const _original_1_1 = () => _original_1_2.x + _attributes; const _arg0 = () => { _attributes++; return [_attributes, _object]; }; const _original_1 = () => { _object += 3; _original_1_2.x += 1; return _object; };
const _result = (q: readonly number[]) => { let s = 0; for (const e of q) s = (s * 7 + e) % 100003; return s; };
const _exp_2 = (a: number, b: number, c: number) => { _attributes++; return (a * 100 + b * 10 + c) % 100003; }; const _lLength = (q: { a: number; b: number; c: number }) => (q.a * 9 + q.b * 5 + q.c) % 100003;
const _binding = (s: string) => { let h = 0; for (let i = 1; i <= s.size(); i++) h = (h * 31 + string.byte(s, i)[0]) % 100003; return h; };
const _binding_4 = (a: number) => ({ m(b: number) { return (a * 3 + b) % 100003; } }); const _original = (s: TemplateStringsArray, a: number, b: number) => (a * 13 + b) % 100003;
_attributes = 3; _object = 1; _v = [1, 2, 3]; _original_1_2 = { x: 1, f: (a) => a + 1 }; o2.l = [4, 5]; { const r0 = _binding(`${([++_object, ..._v].every((_array_9) => { _original_1_2 = { x: 3, f: (q) => q + 5 }; return (_original_1() > 3 || _attributes++ > 5); }) ? _binding_4(1).m(++_object) : 0)}|${_result([_binding(<frame a={(_attributes += 2)} b={_condition}>{_arg0().map((_spread) => <A k={_spread} />).size()}{_original_1()}</frame>), (_v.filter((_newValue_3) => { _original_1_2 = { x: 3, f: (q) => q + 5 }; return ++_object > _original_1(); }).every((_length_1_6, _newValue_1) => (_newValue_1 > 3 || _original_1_2.x++ > 5)) ? _original_1_2.x++ : 0)].map((w) => w))}|${_result(_arg0().map((_exp_2_1) => { _v = [++_object, 2]; return _original_1_2.x++; }))}`); print("0", r0, _attributes % 100003, _object % 100003, _original_1_2.x % 100003, _v.size()); }
_attributes = 2; _object = 1; _v = [1, 2, 3]; _original_1_2 = { x: 1, f: (a) => a + 1 }; o2.l = [4, 5]; { const r1 = _exp_2(_original_1_2.f(math.min(_binding(React.createElement("a", { a: ++_object, b: ++_object }, _original_1_2.f(1), _attributes)), _original_1_2.x++)), _arg0().findIndex((_length_8) => { _v = [(_original_1() + (_attributes += 2)), 2]; return (_v.findIndex((_v_1) => ((_v.size() < 7 ? _v.push(3) : 0) > 3 ? (_v.size() < 7 ? _v.push(3) : 0) > 5 : _original_1() > 1)) > 3 ? _result([..._v].map((_result_1, _attributes_3) => ++_object)) > 5 : (2 * _original_1_2.x - (_v.size() < 7 ? _v.push(3) : 0)) > 1); }), _binding(React.createElement("a", { a: _binding(React.createElement("a", { a: _binding(`${_original_1_2.x}|${_original_1_2.x++}|${_attributes++}`), b: ((_attributes += 2) * _original_1_2.f(1) - _attributes++) }, _original_1_2.x++, _object)), b: _result([_result([..._v, ...[_original_1_2.x++], _attributes++].filter((_exp_1_5, _fn) => _original_1_2.x++ % 2 === 0)), _original_1()].filter((_spread) => (_original_1_2.x++ > 3 ? _object > 5 : _attributes++ > 1))) }, _result(_v.map(() => ++_object)), _binding(<frame a={([..._v, _original_1_2.x].some((_exp_2_4, _arg0_3) => (_v.size() > 3 || _original_1() > 5)) ? _attributes++ : (_v.size() < 7 ? _v.push(3) : 0))} b={_original_1()}>{_v.filter((_newValue_1_1, _newValue_7) => (_condition > 3 || _attributes++ > 5)).map((_original_1_8) => <A k={_original_1_8} />).size()}{_original_1_1()}</frame>)))); print("1", r1, _attributes % 100003, _object % 100003, _original_1_2.x % 100003, _v.size()); }
_attributes = 1; _object = 1; _v = [1, 2, 3]; _original_1_2 = { x: 1, f: (a) => a + 1 }; o2.l = [4, 5]; { const r2 = (_arg0().every((_strings) => _exp_2(_original_1(), _binding(`${_original_1()}|${_original_1()}|${_original_1()}`), _original_1_2.x++) > (_v.filter((_v_9, _result_1) => (_attributes += 2) > (_v.size() < 7 ? _v.push(3) : 0)).some((_original_2) => { _v = [(_attributes += 2), 2]; return _strings % 2 === 0; }) ? _result([++_object, (_attributes += 2)]) : _result(o2.l.filter((_fn) => { _v = [_attributes++, 2]; return (_v[0] > 3 ? _attributes > 5 : _original_1_2.x++ > 1); })))) ? (_exp_2(...([_attributes++, _original_1(), _original_1_2.x++] as [number, number, number])) * ++_object - _binding(<A a={_original_1()} b={(_v.size() < 7 ? _v.push(3) : 0)} {...{ c: _original_1() }} d={2}>{(_attributes += 2)}{_v[0]}<frame q={_original_1()} /></A>)) : 0); print("2", r2, _attributes % 100003, _object % 100003, _original_1_2.x % 100003, _v.size()); }
_attributes = 0; _object = 1; _v = [1, 2, 3]; _original_1_2 = { x: 1, f: (a) => a + 1 }; o2.l = [4, 5]; { const r3 = [..._v, ...[_result([_binding_4(_lLength({ a: _original_1_2.x++, b: _original_1_2.x, c: _original_1() })).m(_original_1_2.x), _result([..._v].filter((_result_1_2) => { _original_1_2 = { x: 3, f: (q) => q + 5 }; return (_original_1_2.x++ > 3 ? _original_1() > 5 : _original_1() > 1); }))].map((w) => w))], ((([++_object, 2].find((_v_6) => !((_v.size() < 7 ? _v.push(3) : 0) < 4)) ?? _attributes++) > 3 || _result(_arg0().map((_length_1, _array) => 2)) > 5) ? _result([_original_1(), 2].filter((_strings_5, _result_1) => (_result_1 > 3 || ++_object > 5))) : _result([..._v, _original_1()].filter((_strings_6) => { if (_original_1_2.x++ > _original_1()) _object++; return (_original_1() > 3 ? (_attributes += 2) > 5 : (_v.size() < 7 ? _v.push(3) : 0) > 1); })))].findIndex((_result_3, _spread) => !(_original`a${(_v.every((_array_9) => ((_v.size() < 7 ? _v.push(3) : 0) > 3 || ++_object > 5)) ? _spread : 0)}b${_attributes++}` < 4)); print("3", r3, _attributes % 100003, _object % 100003, _original_1_2.x % 100003, _v.size()); }
_attributes = 2; _object = 1; _v = [1, 2, 3]; _original_1_2 = { x: 1, f: (a) => a + 1 }; o2.l = [4, 5]; { const r4 = _exp_2(_result([_exp_2(1, (_attributes += 2), _original_1()), _lLength({ a: _original_1(), b: _object, c: _attributes }), _attributes++]), _exp_2(...([(_attributes++ + _attributes++), (_arg0().find((_newValue) => (++_object > 3 ? _original_1() > 5 : ++_object > 1)) ?? (_v.size() < 7 ? _v.push(3) : 0)), _lLength({ a: (_v.size() < 7 ? _v.push(3) : 0), b: ++_object, c: (_v.size() < 7 ? _v.push(3) : 0) })] as [number, number, number])), (([..._v, ...[++_object], _original_1_2.x++].every((_result_2) => (_attributes++ > 3 || ++_object > 5)) ? _original_1() : 0) + _binding(<><A z={1} />{_condition}{(_attributes += 2)}</>))); print("4", r4, _attributes % 100003, _object % 100003, _original_1_2.x % 100003, _v.size()); }
_attributes = 1; _object = 1; _v = [1, 2, 3]; _original_1_2 = { x: 1, f: (a) => a + 1 }; o2.l = [4, 5]; { const r5 = _result([([(_v.some((_exp, _length_1_4) => (_attributes++ > 3 || ++_object > 5)) ? ++_object : _original_1()), ..._v].some((_binding_6) => _binding_4((_attributes += 2)).m(_original_1_2.x++) % 2 === 0) ? ((_attributes += 2) + _original_1_2.x++) : _result([_object, _attributes++].map((w) => w))), _result([..._v, ...[_exp_2(...([(_v.size() < 7 ? _v.push(3) : 0), _binding_4(7).m(_attributes++), _exp_2(...([++_object, 7, _v[0]] as [number, number, number]))] as [number, number, number]))], _original`a${_original_1_2.x++}b${_original_1_1()}`])].map((w) => w)); print("5", r5, _attributes % 100003, _object % 100003, _original_1_2.x % 100003, _v.size()); }
_attributes = 0; _object = 1; _v = [1, 2, 3]; _original_1_2 = { x: 1, f: (a) => a + 1 }; o2.l = [4, 5]; { const r6 = ([..._v, _original_1_2.f((!(_original_1_1() < 4) ? (_attributes += 2) : _original_1_2.x++))].find((_original_8, _binding_2) => (_binding_4(_original_8).m(_binding_4(_binding_2).m((_v.size() < 7 ? _v.push(3) : 0))) > 3 || (_v.filter((_strings_5, _attributes_5) => !(_attributes++ < 4)).findIndex((_newValue_1_6) => !((_attributes += 2) < 4)) + 2) > 5)) ?? (_arg0().find((_condition_5) => { _original_1_2 = { x: 3, f: (q) => q + 5 }; return _original_1() > _attributes++; }) ?? _object)); print("6", r6, _attributes % 100003, _object % 100003, _original_1_2.x % 100003, _v.size()); }
_attributes = 2; _object = 1; _v = [1, 2, 3]; _original_1_2 = { x: 1, f: (a) => a + 1 }; o2.l = [4, 5]; { const r7 = _result([_result([(_original_1_2.x * 2 - (_attributes += 2)), ..._v]), _exp_2(_binding(React.createElement("a", { a: _attributes++, b: (_v.size() < 7 ? _v.push(3) : 0) }, _original_1_1(), (_v.size() < 7 ? _v.push(3) : 0))), _binding(<frame a={(_attributes += 2)} b={_object}>{[..._v, ...[_original_1()], _original_1_2.x++].map((_fn_9) => <A k={_fn_9} />).size()}{_attributes++}</frame>), _v[0])]); print("7", r7, _attributes % 100003, _object % 100003, _original_1_2.x % 100003, _v.size()); }
_attributes = 0; _object = 1; _v = [1, 2, 3]; _original_1_2 = { x: 1, f: (a) => a + 1 }; o2.l = [4, 5]; { const r8 = (_arg0().find((_fn) => _binding_4((_v.size() < 7 ? _v.push(3) : 0)).m(7) % 2 === 0) ?? _result([_binding(<A a={(_attributes += 2)} b={(_attributes += 2)} {...{ c: _object }} d={(_attributes += 2)}>{_original_1_2.x++}{_original_1_2.x++}<frame q={(_v.size() < 7 ? _v.push(3) : 0)} /></A>), _binding(<frame a={_original_1()} b={(_original_1_2.x++ + _attributes++)}>{_v.filter((_exp_1_1, _array) => (_original_1_2.x++ > 3 ? (_attributes += 2) > 5 : _original_1_2.x++ > 1)).map((_condition_4) => <A k={_condition_4} />).size()}{(_attributes += 2)}</frame>)])); print("8", r8, _attributes % 100003, _object % 100003, _original_1_2.x % 100003, _v.size()); }
_attributes = 2; _object = 1; _v = [1, 2, 3]; _original_1_2 = { x: 1, f: (a) => a + 1 }; o2.l = [4, 5]; { const r9 = _result([((_attributes++ > 3 ? _attributes++ > 5 : (_attributes += 2) > 1) ? _result([_original_1(), _original_1()].map((w) => w)) : _binding_4(_v[0]).m(_v.size())), _exp_2(_exp_2(...([_binding(<o2.C a={_original_1_2.x}>{_attributes++}</o2.C>), 1, _binding(<o2.C a={++_object}>{_original_1_2.x++}</o2.C>)] as [number, number, number])), math.max(1, _original_1(), _original_1_2.x++), (_v.filter((_binding_2, _length_1_4) => ++_object % 2 === 0).some((_strings_6) => (++_object > 3 || ++_object > 5)) ? _attributes++ : _result([(_v.size() < 7 ? _v.push(3) : 0), ++_object, _original_1()])))]); print("9", r9, _attributes % 100003, _object % 100003, _original_1_2.x % 100003, _v.size()); }
_attributes = 0; _object = 1; _v = [1, 2, 3]; _original_1_2 = { x: 1, f: (a) => a + 1 }; o2.l = [4, 5]; { const r10 = _result([..._v, _binding(<A a={_binding(React.createElement("a", { a: _binding(<A a={_original_1_2.f(1)} b={_original_1_2.x++} {...{ c: _attributes }} d={++_object}>{_condition}{_attributes++}<frame q={(_attributes += 2)} /></A>), b: _result([(_attributes += 2), ..._v]) }, (_attributes += 2), _binding_4(++_object).m(++_object)))} b={_result([..._v, (_v.size() < 7 ? _v.push(3) : 0)])} {...{ c: _binding(React.createElement("a", { a: _original_1_2.x++, b: (_v.size() < 7 ? _v.push(3) : 0) }, _original_1_2.f(1), _attributes++)) }} d={(_arg0().every((_result_1_3) => { if ((_original_1_2.x++ > 3 ? ++_object > 5 : (_v.size() < 7 ? _v.push(3) : 0) > 1)) _object++; return (_attributes += 2) > ++_object; }) ? _original_1() : 0)}>{_original`a${(_attributes += 2)}b${++_object}`}{_binding(<A a={(_v.size() < 7 ? _v.push(3) : 0)} b={++_object} {...{ c: _condition }} d={_attributes++}>{_attributes++}{(_v.size() < 7 ? _v.push(3) : 0)}<frame q={_original_1_2.x++} /></A>)}<frame q={_result([_result([_original_1(), _original_1()].map((w) => w)), _binding(React.createElement("a", { a: _original_1(), b: 7 }, _original_1_1(), (_v.size() < 7 ? _v.push(3) : 0))), _binding(`${_v.size()}|${_original_1()}|${_attributes++}`)])} /></A>)].map((_original_6) => { const _length_8_55 = _binding(<A a={_original_1_2.x++} b={_binding(React.createElement("a", { a: _object, b: ++_object }, _original_1_2.x++, (_attributes += 2)))} {...{ c: _attributes++ }} d={([..._v, _original_1_2.x++].every((_array_5) => !(_original_1() < 4)) ? _original_1_2.x : 0)}>{(_v.size() < 7 ? _v.push(3) : 0)}{math.min(_attributes++, _attributes++)}<frame q={math.min(_original_1_2.f(1), _original_1_2.x++)} /></A>); _attributes += _length_8_55; return (_binding(<><A z={1} />{_original_1()}{(_v.size() < 7 ? _v.push(3) : 0)}</>) + _result(_arg0())); })); print("10", r10, _attributes % 100003, _object % 100003, _original_1_2.x % 100003, _v.size()); }
_attributes = 3; _object = 1; _v = [1, 2, 3]; _original_1_2 = { x: 1, f: (a) => a + 1 }; o2.l = [4, 5]; { const r11 = _binding(<o2.C a={(_lLength({ a: _attributes++, b: _original_1_2.x++, c: _binding_4(_attributes).m(_attributes++) }) * (o2.l.every((_newValue_1_6) => ++_object > _attributes++) ? _attributes++ : 0) - _original_1_2.f(_original_1_2.x++))}>{_original`a${_result([..._v])}b${_binding_4(7).m(_original_1())}`}</o2.C>); print("11", r11, _attributes % 100003, _object % 100003, _original_1_2.x % 100003, _v.size()); }
_attributes = 1; _object = 1; _v = [1, 2, 3]; _original_1_2 = { x: 1, f: (a) => a + 1 }; o2.l = [4, 5]; { const r12 = _result([(!(_binding(<><A z={1} />{_attributes++}{_original_1_2.x++}</>) < 4) ? _binding(<><A z={1} />{_original_1()}{_original_1_2.x++}</>) : _binding_4(_object).m(_attributes++)), _binding_4(++_object).m(_original_1_1())].map((w) => w)); print("12", r12, _attributes % 100003, _object % 100003, _original_1_2.x % 100003, _v.size()); }
_attributes = 2; _object = 1; _v = [1, 2, 3]; _original_1_2 = { x: 1, f: (a) => a + 1 }; o2.l = [4, 5]; { const r13 = _result(_v.filter((_lLength_3, _newValue_1_5) => !(_exp_2(_result([(_attributes += 2), (_v.size() < 7 ? _v.push(3) : 0)].map((w) => w)), math.min(_original_1_2.x++, _object), math.min(_original_1(), 7)) < 4)).map((_result_1) => { _original_1_2.x = _exp_2(...([_original`a${_attributes}b${(_v.size() < 7 ? _v.push(3) : 0)}`, (_v.size() < 7 ? _v.push(3) : 0), (o2.l.some((_exp_1, _spread) => (++_object > 3 ? _attributes++ > 5 : _attributes++ > 1)) ? _original_1() : _result_1)] as [number, number, number])); return _binding(`${(_attributes += 2)}|${_original_1_1()}|${(_attributes += 2)}`); })); print("13", r13, _attributes % 100003, _object % 100003, _original_1_2.x % 100003, _v.size()); }
_attributes = 2; _object = 1; _v = [1, 2, 3]; _original_1_2 = { x: 1, f: (a) => a + 1 }; o2.l = [4, 5]; { const r14 = _result([_binding(React.createElement("a", { a: (_attributes + 1), b: _binding(<A a={(_attributes += 2)} b={(_attributes += 2)} {...{ c: 7 }} d={_result(o2.l.map((_strings_3) => { _original_1_2.x = (_attributes += 2); return ++_object; }))}>{_binding(`${(_v.size() < 7 ? _v.push(3) : 0)}|${(_v.size() < 7 ? _v.push(3) : 0)}|${(_v.size() < 7 ? _v.push(3) : 0)}`)}{(_v.size() < 7 ? _v.push(3) : 0)}<frame q={math.max(_attributes++, (_attributes += 2), _attributes++)} /></A>) }, _binding_4(_exp_2(...([(_attributes += 2), _attributes, (_v.size() < 7 ? _v.push(3) : 0)] as [number, number, number]))).m((_attributes++ + _original_1())), _binding(<><A z={1} />{_original_1()}{++_object}</>))), ([(_attributes += 2), (_v.some((_length_1) => ((_attributes += 2) > 3 || _original_1() > 5)) ? _v[0] : _original_1_1())].some((_original_6, _result_7) => _original_1_1() % 2 === 0) ? _binding(<frame a={(_attributes += 2)} b={(_v.size() < 7 ? _v.push(3) : 0)}>{[..._v, _original_1_2.f(1)].map((_newValue_1) => <A k={_newValue_1} />).size()}{_original_1_2.x++}</frame>) : _binding(<frame a={++_object} b={_original_1_2.f(1)}>{o2.l.map((_newValue_8) => <A k={_newValue_8} />).size()}{_condition}</frame>))].filter((_attributes_2) => { _v = [_lLength({ a: (_attributes++ + 7), b: ++_object, c: (_v.size() < 7 ? _v.push(3) : 0) }), 2]; return !(_result([..._v, _original_1_2.f(1)].map((_fn) => ++_object)) < 4); })); print("14", r14, _attributes % 100003, _object % 100003, _original_1_2.x % 100003, _v.size()); }
_attributes = 2; _object = 1; _v = [1, 2, 3]; _original_1_2 = { x: 1, f: (a) => a + 1 }; o2.l = [4, 5]; { const r15 = _result([..._v].filter((_object_7) => _exp_2(...([_original_1_2.x++, _binding(React.createElement("a", { a: ++_object, b: _condition }, (_attributes += 2), 1)), _exp_2(++_object, _original_1(), _original_1())] as [number, number, number])) > math.max(_original_1_2.x++, _binding(<o2.C a={1}>{(_v.size() < 7 ? _v.push(3) : 0)}</o2.C>), 2))); print("15", r15, _attributes % 100003, _object % 100003, _original_1_2.x % 100003, _v.size()); }
_attributes = 3; _object = 1; _v = [1, 2, 3]; _original_1_2 = { x: 1, f: (a) => a + 1 }; o2.l = [4, 5]; { const r16 = _exp_2(...([_result([_original_1_2.x++, _attributes++, (_v.size() < 7 ? _v.push(3) : 0)]), _lLength({ a: _original`a${math.min((_v.size() < 7 ? _v.push(3) : 0), _original_1_2.f(1))}b${_binding(<frame a={_attributes++} b={_v[0]}>{_v.map((_condition_3) => _original_1_2.x++).map((_length_5) => <A k={_length_5} />).size()}{_attributes++}</frame>)}`, b: (_original_1() + _original_1()), c: _binding(React.createElement("a", { a: (_attributes += 2), b: (_v.size() < 7 ? _v.push(3) : 0) }, (_v.map(() => _condition).every((_result_7, _v_3) => (_v_3 > 3 ? ++_object > 5 : _attributes++ > 1)) ? _original_1_2.x++ : 0), 7)) }), _exp_2(_result([_exp_2(_original_1(), _original_1_2.x++, _original_1()), ++_object].map((w) => w)), _binding(React.createElement("a", { a: _result([(_v.size() < 7 ? _v.push(3) : 0), 7].filter((_result_1) => { if (((_v.size() < 7 ? _v.push(3) : 0) > 3 || _original_1() > 5)) _object++; return (_original_1_2.x++ > 3 || _original_1_2.x > 5); })), b: _exp_2(...([++_object, (_v.size() < 7 ? _v.push(3) : 0), _original_1_2.x++] as [number, number, number])) }, ++_object, _lLength({ a: _original_1_2.f(1), b: _original_1_2.x++, c: 7 }))), o2.l.findIndex((_array_8) => _original_1() > _original_1()))] as [number, number, number])); print("16", r16, _attributes % 100003, _object % 100003, _original_1_2.x % 100003, _v.size()); }
_attributes = 2; _object = 1; _v = [1, 2, 3]; _original_1_2 = { x: 1, f: (a) => a + 1 }; o2.l = [4, 5]; { const r17 = _exp_2(([..._v, ...[1], _binding(<A a={_original_1_2.x++} b={(_v.size() < 7 ? _v.push(3) : 0)} {...{ c: 1 }} d={++_object}>{_original_1_1()}{(_v.size() < 7 ? _v.push(3) : 0)}<frame q={_original_1()} /></A>)].every((_array_3) => { if (_original_1_2.x++ > _original_1()) _object++; return _condition % 2 === 0; }) ? _original_1() : 0), _original_1_2.f(_result(_v.filter((_attributes_1) => { _original_1_2 = { x: 3, f: (q) => q + 5 }; return (_original_1() > 3 || (_v.size() < 7 ? _v.push(3) : 0) > 5); }).map((_binding_6) => ++_object))), _exp_2(...([_result([_binding(<o2.C a={_attributes++}>{_condition}</o2.C>), _original_1_2.f(2), _original_1_2.f(++_object)]), _result([++_object, _binding_4(++_object).m(_original_1_2.f(1))].map((w) => w)), _exp_2(...([(_v.size() < 7 ? _v.push(3) : 0), [..._v, _original_1()].findIndex((_original_6) => (++_object > 3 || _attributes > 5)), _exp_2(...([7, (_v.size() < 7 ? _v.push(3) : 0), _v.size()] as [number, number, number]))] as [number, number, number]))] as [number, number, number]))); print("17", r17, _attributes % 100003, _object % 100003, _original_1_2.x % 100003, _v.size()); }
_attributes = 3; _object = 1; _v = [1, 2, 3]; _original_1_2 = { x: 1, f: (a) => a + 1 }; o2.l = [4, 5]; { const r18 = (_arg0().every((_newValue_1_3) => _binding(<><A z={1} />{(((_v.size() < 7 ? _v.push(3) : 0) > 3 || _attributes++ > 5) ? _attributes++ : (_attributes += 2))}{_original_1_2.x++}</>) > _binding(React.createElement("a", { a: ++_object, b: 7 }, 2, ++_object))) ? _original_1_2.f(_original_1()) : 0); print("18", r18, _attributes % 100003, _object % 100003, _original_1_2.x % 100003, _v.size()); }
_attributes = 1; _object = 1; _v = [1, 2, 3]; _original_1_2 = { x: 1, f: (a) => a + 1 }; o2.l = [4, 5]; { const r19 = _binding_4(_v.map((_v_1, _attributes_2) => _v[0]).findIndex((_original_7, _result_2) => ((_v.size() < 7 ? _v.push(3) : 0) > 3 || _original_1_2.x++ > 5))).m([([..._v, ...[(_attributes += 2)], _attributes].some((_newValue_1_1) => { _original_1_2.x = _original_1_2.x++; return (_original_1_2.x++ > 3 ? _attributes++ > 5 : _object > 1); }) ? _original_1_2.x++ : (_attributes += 2)), ..._v].findIndex((_exp_1_6, _original_1_6) => _original_1_2.f(_original_1_6) % 2 === 0)); print("19", r19, _attributes % 100003, _object % 100003, _original_1_2.x % 100003, _v.size()); }
_attributes = 2; _object = 1; _v = [1, 2, 3]; _original_1_2 = { x: 1, f: (a) => a + 1 }; o2.l = [4, 5]; { const r20 = _binding(<frame a={((_v.some((_array, _newValue) => ((_attributes += 2) > 3 || _original_1_2.x++ > 5)) ? _binding(<o2.C a={_attributes++}>{_original_1()}</o2.C>) : _binding(<><A z={1} />{++_object}{_original_1()}</>)) + _v.findIndex((_exp_2_9) => { _v = [(_v.size() < 7 ? _v.push(3) : 0), 2]; return _original_1() > (_attributes += 2); }))} b={_exp_2((_v.size() < 7 ? _v.push(3) : 0), (_v.size() < 7 ? _v.push(3) : 0), _original_1())}>{o2.l.map((_newValue_5) => <A k={_newValue_5} />).size()}{_binding_4(_binding(<A a={++_object} b={_v[0]} {...{ c: _original_1_2.x++ }} d={_original_1_2.f(1)}>{_original_1()}{(_attributes += 2)}<frame q={(_v.size() < 7 ? _v.push(3) : 0)} /></A>)).m(_result([..._v].filter((_length_1_2, _result_1_6) => !(7 < 4))))}</frame>); print("20", r20, _attributes % 100003, _object % 100003, _original_1_2.x % 100003, _v.size()); }
_attributes = 2; _object = 1; _v = [1, 2, 3]; _original_1_2 = { x: 1, f: (a) => a + 1 }; o2.l = [4, 5]; { const r21 = (_binding(<frame a={([(_v.size() < 7 ? _v.push(3) : 0), ..._v].find((_arg0_6, _strings) => (_original_1() > 3 || ++_object > 5)) ?? _original_1_2.x++)} b={++_object}>{[..._v].map((_result_9) => <A k={_result_9} />).size()}{_binding(<A a={++_object} b={_attributes++} {...{ c: 1 }} d={_attributes}>{_attributes}{(_v.size() < 7 ? _v.push(3) : 0)}<frame q={(_attributes += 2)} /></A>)}</frame>) + ((_original_1_2.x++ > 3 ? (_v.size() < 7 ? _v.push(3) : 0) > 5 : _original_1_2.x++ > 1) ? _attributes++ : _attributes++)); print("21", r21, _attributes % 100003, _object % 100003, _original_1_2.x % 100003, _v.size()); }
_attributes = 2; _object = 1; _v = [1, 2, 3]; _original_1_2 = { x: 1, f: (a) => a + 1 }; o2.l = [4, 5]; { const r22 = math.min(_binding(<o2.C a={_original`a${7}b${++_object}`}>{_exp_2((_attributes > _attributes++ ? 2 : (_v.size() < 7 ? _v.push(3) : 0)), _exp_2(_attributes++, _original_1_2.x++, (_v.size() < 7 ? _v.push(3) : 0)), _result(_v.map((_original_1_5) => _original_1())))}</o2.C>), _binding(<o2.C a={(!(_original_1_2.x++ < 4) ? math.max(++_object, _original_1(), 1) : math.min(_original_1(), (_v.size() < 7 ? _v.push(3) : 0)))}>{_binding(<o2.C a={[..._v, ...[_v[0]], ++_object].findIndex((_attributes_5) => { const _array_5_102 = _object; _attributes += _array_5_102; return (_attributes > 3 || _original_1_2.x++ > 5); })}>{(++_object > _condition ? ++_object : _attributes++)}</o2.C>)}</o2.C>)); print("22", r22, _attributes % 100003, _object % 100003, _original_1_2.x % 100003, _v.size()); }
_attributes = 2; _object = 1; _v = [1, 2, 3]; _original_1_2 = { x: 1, f: (a) => a + 1 }; o2.l = [4, 5]; { const r23 = _original_1_2.f(_exp_2((_attributes++ > (_attributes += 2) ? _original_1_2.x : _original_1_1()), (_v.map((_length_1) => 1).find((_object_3, _original_1_3) => !(_v.size() < 4)) ?? _original_1_2.x++), _result([_original_1_2.f(1), (_v.find((_result_1) => _original_1() % 2 === 0) ?? _v.size())]))); print("23", r23, _attributes % 100003, _object % 100003, _original_1_2.x % 100003, _v.size()); }
_attributes = 3; _object = 1; _v = [1, 2, 3]; _original_1_2 = { x: 1, f: (a) => a + 1 }; o2.l = [4, 5]; { const r24 = _original`a${_result([_result([..._v, _result([_original_1_2.x++, ..._v])]), [..._v, math.min(_original_1_2.x++, _original_1())].findIndex((_spread, _strings) => (_v.size() < 7 ? _v.push(3) : 0) > _attributes++), _result([_v.size(), ++_object].map((w) => w))])}b${[_binding(<A a={_attributes++} b={_attributes++} {...{ c: _original_1_2.x++ }} d={_original_1_1()}>{_original_1()}{_original_1_2.f(1)}<frame q={_attributes++} /></A>), _original_1_2.x++].findIndex((_newValue, _newValue_1_8) => _original_1() % 2 === 0)}`; print("24", r24, _attributes % 100003, _object % 100003, _original_1_2.x % 100003, _v.size()); }
