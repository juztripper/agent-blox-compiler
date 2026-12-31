//@ 1
let x = 1; const y = x++ + x++ * x--; print(x,y);

//@ 2
let x = 1; print(x, x++, x, ++x, x);

//@ 3
//= kept: `%` of a negative number, and of infinity, is Luau's
print(-7%3, 7%-3, -7%-3, 5.5%-2, -0%5, 7%math.huge, -7%math.huge); let a=-7; a%=3; print(a);

//@ 4
//= kept: bits are unsigned in Luau
print(-1>>>0, -1>>1, -8>>>1, 1<<31, 1<<32, 1<<33, ~5, ~-1, -5&3, -5|3, -5^3, 5>>33);

//@ 5
//= kept: bits are unsigned in Luau
let x=-1; x>>>=1; print(x); x=-16; x>>=2; print(x); x=5; x<<=30; print(x); x=-3; x&=7; print(x); x=2**31; print(x|0, x>>0);

//@ 6
//= kept: bits are unsigned in Luau
print(1.7|0, -1.7|0, 2**32+5|0, ~~-3.9, ~~3.9);

//@ 7
print(0/0===0/0, 1/0, -1/0, 0===-0, 2**-1, (-2)**2, 2**3**2, -(2**2));

//@ 8
//= kept: `-0` keeps its sign as text
print(`${1.0} ${0.1+0.2} ${1e21} ${1e100} ${-0} ${100000000000000000000} ${1/3} ${123456789012}`);

//@ 9
//= kept: `undefined` is `nil` as text
print(1+"a"+2, "a"+1+2, 1+2+"a", "x"+true, "x"+undefined);

//@ 10
print("a"<"b","a"<"B","Z"<"a","10"<"9","a"<"ab", "é">"z");

//@ 11
enum E{A,B="b",C=5,D,F=1<<3} print(E.A,E.B,E.C,E.D,E.F,E[0],E[6]); const enum G{X=3,Y} print(G.Y);

//@ 12
print(0xff, 0b101, 0o17, 1_000, .5, 1e3, 5., 0xFFFFFFFFFF);

//@ 13
let i=5; print(i--- -1, i, - --i, -i--, i);

//@ 14
enum E{A,B} const f=(e:E)=>e?"t":"f"; print(f(E.A),f(E.B)); enum S{A="",B="b"} const g=(e:S)=>e?"t":"f"; print(g(S.A),g(S.B));

//@ 15
const s="héllo"; print(s.size()); print("abc".sub(1,2),"abc".upper());

//@ 16
const s="a\tb\\\"'`${1}\u{1F600}\x41\0z"; print(s.size()); print("line1\
cont"); print(`multi
line ${`nested ${1+1}`}`);

//@ 17
print("a"+`b${1}`+"c", `{x}`, `\{y\}`, `${"{"}`, `\`q\``, `$`, `%d`);

//@ 18
let a=1; a+=a++ + ++a; print(a); let b="x"; b+=b+=1; print(b); let c=5; c-=c-=2; print(c); c*=-c; print(c); c**=2; print(c);

//@ 19
print("a,b".split(",").join(";"), "abc".rep(2), "abc".reverse(), "aXb".lower(), "abc".byte(1)[0], " x ".size(), "%d".format(5));

//@ 20
enum E{A=-1,B,C=~1,D=1/2,X="q".size()} print(E.A,E.B,E.D,E.X,E[-1],E[0]);

//@ 21
enum E{A="a",B="b"} print(E["A"]); const k:keyof typeof E="B"; print(E[k]); enum F{Q=1,R=Q*2,S=R|1} print(F.S,F[3]); let e:E=E.A; print(e===E.A);

//@ 22
//= refused noVar
var x=1; print(x);

//@ 23
//= refused noIndexWithoutCall
const x="a" as string; print(x.size, x["size"]());

//@ 24
//= refused noImportMeta
print(import.meta);

//@ 25
const s="abc"; let i=-1; print(s[i]); i=-2; print(s[i]); i=-3; print(s[i], s[i]===undefined); print(s[3],s[0.5]);

//@ 26
//= refused noTypeOfExpression
print(typeof 1);

//@ tag plain
const hx = (s: string) => { const o = new Array<string>(); for (let i = 1; i <= s.size(); i++) o.push(string.format("%02x", string.byte(s, i)[0])); return o.join(""); };
const tag = (s: TemplateStringsArray, ...a: unknown[]) => { const o = new Array<string>(); for (let i = 0; i < 6; i++) { const q = (s as unknown as (string | undefined)[])[i]; o.push(q === undefined ? "nil" : hx(q)); } print(o.join(","), a.size(), a[0], a[1]); return 1; };
tag`abc`; tag``; tag`a${1}b${2}c`; tag`${1}${2}`;

//@ tag escapes
//= fixed: backslashes and control characters are escaped
const hx = (s: string) => { const o = new Array<string>(); for (let i = 1; i <= s.size(); i++) o.push(string.format("%02x", string.byte(s, i)[0])); return o.join(""); };
const tag = (s: TemplateStringsArray, ...a: unknown[]) => { const o = new Array<string>(); for (let i = 0; i < 6; i++) { const q = (s as unknown as (string | undefined)[])[i]; o.push(q === undefined ? "nil" : hx(q)); } print(o.join(","), a.size(), a[0], a[1]); return 1; };
tag`\n\t\\n\x41\u0041\u{1F600}\0\`\$\{${1}\\`; tag`\\`; tag`\'\"`; tag`a\\b${1}\\n`;

//@ tag surrogate
const hx = (s: string) => { const o = new Array<string>(); for (let i = 1; i <= s.size(); i++) o.push(string.format("%02x", string.byte(s, i)[0])); return o.join(""); };
const tag = (s: TemplateStringsArray, ...a: unknown[]) => { const o = new Array<string>(); for (let i = 0; i < 6; i++) { const q = (s as unknown as (string | undefined)[])[i]; o.push(q === undefined ? "nil" : hx(q)); } print(o.join(","), a.size(), a[0], a[1]); return 1; };
tag`\uD83D\uDE00`;

//@ tag invalid esc
//= fixed: backslashes and control characters are escaped
const hx = (s: string) => { const o = new Array<string>(); for (let i = 1; i <= s.size(); i++) o.push(string.format("%02x", string.byte(s, i)[0])); return o.join(""); };
const tag = (s: TemplateStringsArray, ...a: unknown[]) => { const o = new Array<string>(); for (let i = 0; i < 6; i++) { const q = (s as unknown as (string | undefined)[])[i]; o.push(q === undefined ? "nil" : hx(q)); } print(o.join(","), a.size(), a[0], a[1]); return 1; };
tag`\unicode${1}\xzz${2}ok`;

//@ tag octal
//= fixed: the text of a tagged template arrives as it is written
const hx = (s: string) => { const o = new Array<string>(); for (let i = 1; i <= s.size(); i++) o.push(string.format("%02x", string.byte(s, i)[0])); return o.join(""); };
const tag = (s: TemplateStringsArray, ...a: unknown[]) => { const o = new Array<string>(); for (let i = 0; i < 6; i++) { const q = (s as unknown as (string | undefined)[])[i]; o.push(q === undefined ? "nil" : hx(q)); } print(o.join(","), a.size(), a[0], a[1]); return 1; };
tag`\01`;

//@ tag newline
//= fixed: the text of a tagged template arrives as it is written
const hx = (s: string) => { const o = new Array<string>(); for (let i = 1; i <= s.size(); i++) o.push(string.format("%02x", string.byte(s, i)[0])); return o.join(""); };
const tag = (s: TemplateStringsArray, ...a: unknown[]) => { const o = new Array<string>(); for (let i = 0; i < 6; i++) { const q = (s as unknown as (string | undefined)[])[i]; o.push(q === undefined ? "nil" : hx(q)); } print(o.join(","), a.size(), a[0], a[1]); return 1; };
tag`
line
${1}

x]]y]=]`; tag`
`; tag`
\n`; tag`]]
]`;

//@ tag cont
const hx = (s: string) => { const o = new Array<string>(); for (let i = 1; i <= s.size(); i++) o.push(string.format("%02x", string.byte(s, i)[0])); return o.join(""); };
const tag = (s: TemplateStringsArray, ...a: unknown[]) => { const o = new Array<string>(); for (let i = 0; i < 6; i++) { const q = (s as unknown as (string | undefined)[])[i]; o.push(q === undefined ? "nil" : hx(q)); } print(o.join(","), a.size(), a[0], a[1]); return 1; };
tag`a\
b`;

//@ tag quotes
const hx = (s: string) => { const o = new Array<string>(); for (let i = 1; i <= s.size(); i++) o.push(string.format("%02x", string.byte(s, i)[0])); return o.join(""); };
const tag = (s: TemplateStringsArray, ...a: unknown[]) => { const o = new Array<string>(); for (let i = 0; i < 6; i++) { const q = (s as unknown as (string | undefined)[])[i]; o.push(q === undefined ? "nil" : hx(q)); } print(o.join(","), a.size(), a[0], a[1]); return 1; };
tag`"`; tag`'`; tag`"'`; tag`"'\\`; tag`{x}`; tag`"'\n`;

//@ tag unicode raw
const hx = (s: string) => { const o = new Array<string>(); for (let i = 1; i <= s.size(); i++) o.push(string.format("%02x", string.byte(s, i)[0])); return o.join(""); };
const tag = (s: TemplateStringsArray, ...a: unknown[]) => { const o = new Array<string>(); for (let i = 0; i < 6; i++) { const q = (s as unknown as (string | undefined)[])[i]; o.push(q === undefined ? "nil" : hx(q)); } print(o.join(","), a.size(), a[0], a[1]); return 1; };
tag`é x😀`;

//@ tag nul
//= fixed: backslashes and control characters are escaped
const hx = (s: string) => { const o = new Array<string>(); for (let i = 1; i <= s.size(); i++) o.push(string.format("%02x", string.byte(s, i)[0])); return o.join(""); };
const tag = (s: TemplateStringsArray, ...a: unknown[]) => { const o = new Array<string>(); for (let i = 0; i < 6; i++) { const q = (s as unknown as (string | undefined)[])[i]; o.push(q === undefined ? "nil" : hx(q)); } print(o.join(","), a.size(), a[0], a[1]); return 1; };
tag`\x001`; tag`\0a`;

//@ tag CR esc
//= fixed: backslashes and control characters are escaped
const hx = (s: string) => { const o = new Array<string>(); for (let i = 1; i <= s.size(); i++) o.push(string.format("%02x", string.byte(s, i)[0])); return o.join(""); };
const tag = (s: TemplateStringsArray, ...a: unknown[]) => { const o = new Array<string>(); for (let i = 0; i < 6; i++) { const q = (s as unknown as (string | undefined)[])[i]; o.push(q === undefined ? "nil" : hx(q)); } print(o.join(","), a.size(), a[0], a[1]); return 1; };
tag`\r\n1`; tag`"'\r\n`; tag`\r`;

//@ tag order
const hx = (s: string) => { const o = new Array<string>(); for (let i = 1; i <= s.size(); i++) o.push(string.format("%02x", string.byte(s, i)[0])); return o.join(""); };
const tag = (s: TemplateStringsArray, ...a: unknown[]) => { const o = new Array<string>(); for (let i = 0; i < 6; i++) { const q = (s as unknown as (string | undefined)[])[i]; o.push(q === undefined ? "nil" : hx(q)); } print(o.join(","), a.size(), a[0], a[1]); return 1; };
let n = 0; tag`${n}${n++}${[1].map(() => n++)[0]}${n}`; const o = { t: tag }; o.t`${(n = 9)}`;

//@ tag method this
//= refused noIndexWithoutCall
const hx = (s: string) => { const o = new Array<string>(); for (let i = 1; i <= s.size(); i++) o.push(string.format("%02x", string.byte(s, i)[0])); return o.join(""); };
const tag = (s: TemplateStringsArray, ...a: unknown[]) => { const o = new Array<string>(); for (let i = 0; i < 6; i++) { const q = (s as unknown as (string | undefined)[])[i]; o.push(q === undefined ? "nil" : hx(q)); } print(o.join(","), a.size(), a[0], a[1]); return 1; };
class K { v = 5; t(s: TemplateStringsArray, ...a: unknown[]) { print(this.v, s[0], a.size()); } } new K().t`x${1}`; const k = new K(); k.t`y`;

//@ tag optional spread
const hx = (s: string) => { const o = new Array<string>(); for (let i = 1; i <= s.size(); i++) o.push(string.format("%02x", string.byte(s, i)[0])); return o.join(""); };
const tag = (s: TemplateStringsArray, ...a: unknown[]) => { const o = new Array<string>(); for (let i = 0; i < 6; i++) { const q = (s as unknown as (string | undefined)[])[i]; o.push(q === undefined ? "nil" : hx(q)); } print(o.join(","), a.size(), a[0], a[1]); return 1; };
const f = (s: TemplateStringsArray) => tag; f`a`` b`;

//@ str escapes
const hx = (s: string) => { const o = new Array<string>(); for (let i = 1; i <= s.size(); i++) o.push(string.format("%02x", string.byte(s, i)[0])); return o.join(""); };
const tag = (s: TemplateStringsArray, ...a: unknown[]) => { const o = new Array<string>(); for (let i = 0; i < 6; i++) { const q = (s as unknown as (string | undefined)[])[i]; o.push(q === undefined ? "nil" : hx(q)); } print(o.join(","), a.size(), a[0], a[1]); return 1; };
print(hx("\0" + "1"), hx("a\x001"), hx("\r"), hx("\b\f\v"), hx("\a\z\q\e"), hx('\''), hx("\""), hx("\u{10FFFF}"), hx("\\n"), hx("\/"));

//@ tpl escapes
const hx = (s: string) => { const o = new Array<string>(); for (let i = 1; i <= s.size(); i++) o.push(string.format("%02x", string.byte(s, i)[0])); return o.join(""); };
const tag = (s: TemplateStringsArray, ...a: unknown[]) => { const o = new Array<string>(); for (let i = 0; i < 6; i++) { const q = (s as unknown as (string | undefined)[])[i]; o.push(q === undefined ? "nil" : hx(q)); } print(o.join(","), a.size(), a[0], a[1]); return 1; };
print(hx(`\0${1}\x00${2}`), hx(`{${1}}`), hx(`\{${1}\}`), hx(`\\{${1}`), hx(`\${1}`), hx(`\`${1}\``), hx(`\u{41}${1}\u0042`), hx(`\u{0}5${1}`));

//@ prop names
const hx = (s: string) => { const o = new Array<string>(); for (let i = 1; i <= s.size(); i++) o.push(string.format("%02x", string.byte(s, i)[0])); return o.join(""); };
const tag = (s: TemplateStringsArray, ...a: unknown[]) => { const o = new Array<string>(); for (let i = 0; i < 6; i++) { const q = (s as unknown as (string | undefined)[])[i]; o.push(q === undefined ? "nil" : hx(q)); } print(o.join(","), a.size(), a[0], a[1]); return 1; };
const o = { "a\0b": 1, "a\\b": 2, "a\nb": 3, "a\"b": 4, 'q"\'': 5, "\r": 6, "\u0041": 7 }; const ks = new Array<string>(); for (const [k, v] of pairs(o)) ks.push(hx(k as string) + v); ks.sort(); print(ks.join(), o["a\0b"], o["a\\b"], o.A, o["\r"]);

//@ enum strings
//= fixed: backslashes and control characters are escaped
const hx = (s: string) => { const o = new Array<string>(); for (let i = 1; i <= s.size(); i++) o.push(string.format("%02x", string.byte(s, i)[0])); return o.join(""); };
const tag = (s: TemplateStringsArray, ...a: unknown[]) => { const o = new Array<string>(); for (let i = 0; i < 6; i++) { const q = (s as unknown as (string | undefined)[])[i]; o.push(q === undefined ? "nil" : hx(q)); } print(o.join(","), a.size(), a[0], a[1]); return 1; };
enum E { A = "a\\b", B = "\0" + "1", C = "\r\n", D = `x\ny`, "k\\q" = 4 } print(hx(E.A), hx(E.B), hx(E.C), hx(E.D), E["k\\q"], hx(E[4])); const enum F { A = "\\d" } print(hx(F.A));

//@ case strings
const hx = (s: string) => { const o = new Array<string>(); for (let i = 1; i <= s.size(); i++) o.push(string.format("%02x", string.byte(s, i)[0])); return o.join(""); };
const tag = (s: TemplateStringsArray, ...a: unknown[]) => { const o = new Array<string>(); for (let i = 0; i < 6; i++) { const q = (s as unknown as (string | undefined)[])[i]; o.push(q === undefined ? "nil" : hx(q)); } print(o.join(","), a.size(), a[0], a[1]); return 1; };
const f = (s: string) => { switch (s) { case "\\n": return 1; case "\n": return 2; case "\0": return 3; case `\\`: return 4; default: return 0; } }; print(f("\\n"), f("\n"), f("\0"), f("\\"));

//@ destruct key
const hx = (s: string) => { const o = new Array<string>(); for (let i = 1; i <= s.size(); i++) o.push(string.format("%02x", string.byte(s, i)[0])); return o.join(""); };
const tag = (s: TemplateStringsArray, ...a: unknown[]) => { const o = new Array<string>(); for (let i = 0; i < 6; i++) { const q = (s as unknown as (string | undefined)[])[i]; o.push(q === undefined ? "nil" : hx(q)); } print(o.join(","), a.size(), a[0], a[1]); return 1; };
const { "a\\b": x, ["c\\d"]: y } = { "a\\b": 1, "c\\d": 2 }; print(x, y); class K { "m\\n" = 3; "f\\g"() { return 4; } } print(new K()["m\\n"], new K()["f\\g"]());

//@ comma
let i = 0, j = 5; i++, j--; print(i, j); const v = (i++, j++, i + j); print(v, i, j); i = (print("x"), 3); print(i); (print("a"), print("b")), print("c");
