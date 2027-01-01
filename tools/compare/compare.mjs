// Compiles programs with roblox-ts and with this compiler, runs both and the JavaScript, and prints what differs from
// the verdicts that stand above the programs. docs/comparing.md explains the verdicts and the options.
import { spawn, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { rm } from "node:fs/promises";
import { availableParallelism } from "node:os";
import { basename, dirname, extname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { randomPrograms } from "./random.mjs";

const windows = process.platform === "win32";
const tool = dirname(fileURLToPath(import.meta.url));
const root = resolve(tool, "../..");
const target = resolve(root, process.env.CARGO_TARGET_DIR ?? "target");

const { values: options, positionals } = parseArgs({
	allowPositionals: true,
	options: {
		rbxtsc: { type: "string", default: process.env.RBXTSC ?? join(target, "measure", windows ? "rbxtsc.exe" : "rbxtsc") },
		"roblox-ts": { type: "string" },
		lune: { type: "string", default: "lune" },
		only: { type: "string" },
		show: { type: "boolean" },
		update: { type: "boolean" },
		random: { type: "string" },
		count: { type: "string", default: "400" },
		jobs: { type: "string", default: String(availableParallelism()) },
	},
});

function fail(message) {
	console.error(message);
	process.exit(1);
}

// ---- the programs ----------------------------------------------------------------------------------------------------

// `//@ name`, then for one that differs `//= fixed: why`, and `//> …` for each line that it prints here
const HEADER = /^\/\/@ /m;
const VERDICT = /^\/\/= (\w+)(?: ([\w, -]+?))?(?:: (.*))?$/;

function parse(file) {
	const content = readFileSync(file, "utf8").replace(/\r\n/g, "\n");
	const extension = extname(file);
	const topic = basename(file, extension);
	if (!HEADER.test(content)) {
		return [{ file, topic, extension, name: "", code: content, expected: undefined }];
	}
	return content
		.split(HEADER)
		.slice(1)
		.map(part => {
			const lines = part.trimEnd().split("\n");
			const program = { file, topic, extension, name: lines.shift().trim(), expected: { verdict: "same" } };
			if (lines[0]?.startsWith("//= ")) {
				const [, verdict, codes, reason] = VERDICT.exec(lines.shift()) ?? fail(`${file}: the verdict of "${program.name}" can't be read`);
				program.expected = { verdict, codes, reason };
			}
			const output = [];
			while (lines[0]?.startsWith("//>")) {
				output.push(lines.shift().slice(4));
			}
			if (program.expected.verdict === "own") {
				program.expected.output = output.join("\n");
			}
			return { ...program, code: `${lines.join("\n")}\n` };
		});
}

function print({ name, expected: { verdict, codes, reason, output }, code }) {
	const head = verdict === "same" ? "" : `//= ${verdict}${codes ? ` ${codes}` : ""}${reason ? `: ${reason}` : ""}\n`;
	return `//@ ${name}\n${head}${output === undefined ? "" : output.replace(/^/gm, "//> ").replace(/ $/gm, "") + "\n"}${code.trimEnd()}\n`;
}

const random = options.random !== undefined;
const files = (positionals.length > 0 ? positionals : [join(tool, "programs")]).flatMap(path =>
	statSync(path).isDirectory() ? readdirSync(path).map(name => join(path, name)) : [path],
);
let programs = random ? randomPrograms(Number(options.random), Number(options.count)) : files.flatMap(parse);
if (options.only !== undefined) {
	programs = programs.filter(({ topic, name }) => `${topic}: ${name}`.includes(options.only));
}
if (programs.length === 0) {
	fail("There is no such program.");
} else if (!existsSync(options.rbxtsc)) {
	fail(`There is no ${options.rbxtsc}. Run \`just build\` first.`);
}
programs.forEach((program, number) => Object.assign(program, { number, title: `${program.topic}${program.name ? `: ${program.name}` : ""}` }));
const twice = programs.find(({ title, file }, i) => programs.findIndex(other => other.title === title && other.file === file) !== i);
if (twice) {
	fail(`Two programs are called "${twice.title}".`);
}

// ---- the compilers ---------------------------------------------------------------------------------------------------

function run(command, args, { cwd, stdio = ["ignore", "pipe", "pipe"], shell } = {}) {
	return new Promise((done, reject) => {
		const child = spawn(command, args, { cwd, stdio, shell });
		const output = ["", ""];
		[child.stdout, child.stderr].forEach((stream, i) => stream?.setEncoding("utf8").on("data", text => (output[i] += text)));
		child.on("error", reject);
		child.on("close", status => done({ status, stdout: output[0], stderr: output[1] }));
	});
}

// a folder, or the version on npm that was made from `tools/roblox-ts-commit`
async function findStock() {
	const commit = readFileSync(join(root, "tools", "roblox-ts-commit"), "utf8").trim();
	const wanted = options["roblox-ts"] ?? `3.0.0-dev-${commit.slice(0, 7)}`;
	if (existsSync(join(wanted, "out", "Project"))) {
		return resolve(wanted);
	}
	const folder = join(target, "compare", `roblox-ts-${wanted}`);
	const stock = join(folder, "node_modules", "roblox-ts");
	if (!existsSync(join(folder, "installed"))) {
		mkdirSync(folder, { recursive: true });
		writeFileSync(join(folder, "package.json"), '{ "private": true }');
		const { status } = await run(`npm install --ignore-scripts --no-audit --no-fund roblox-ts@${wanted}`, [], { cwd: folder, stdio: "inherit", shell: true });
		if (status !== 0) {
			fail(`npm can't install roblox-ts@${wanted}.`);
		}
		writeFileSync(join(folder, "installed"), "");
	}
	return stock;
}

const work = join(target, "compare", `run-${process.pid}`);
const compilerOptions = {
	allowSyntheticDefaultImports: true,
	experimentalDecorators: true,
	forceConsistentCasingInFileNames: true,
	jsx: "react",
	jsxFactory: "React.createElement",
	jsxFragmentFactory: "React.Fragment",
	moduleDetection: "force",
	noLib: true,
	outDir: "out",
	resolveJsonModule: true,
	rootDir: "src",
	strict: true,
	target: "ESNext",
	typeRoots: ["../node_modules/@rbxts"],
	types: ["types", "compiler-types"],
};
const include = ["src", "../globals.d.ts"];

function writeProject(name, chosen, extra) {
	const folder = join(work, name);
	rmSync(folder, { recursive: true, force: true });
	for (const program of chosen) {
		const sources = join(folder, "src", `p${program.number}`);
		mkdirSync(sources, { recursive: true });
		// `//@@ name` starts another file of the same program
		const [main, ...others] = program.code.split(/^\/\/@@ /m);
		writeFileSync(join(sources, `main${program.extension}`), main);
		for (const other of others) {
			const end = other.indexOf("\n");
			writeFileSync(join(sources, `${other.slice(0, end).trim()}${program.extension}`), other.slice(end + 1));
		}
		program.source = read(sources);
	}
	writeFileSync(join(folder, "tsconfig.json"), JSON.stringify({ compilerOptions: { ...compilerOptions, ...extra }, include }));
	const tree = { $className: "DataModel", ReplicatedStorage: { include: { $path: "include" }, out: { $path: "out" } } };
	writeFileSync(join(folder, "default.project.json"), JSON.stringify({ name: "programs", tree }));
	return folder;
}

const built = (project, { number }) => ({ files: read(join(project, "out", `p${number}`)), folder: `p${number}`, include: join(project, "include") });
const read = folder =>
	Object.fromEntries(
		readdirSync(folder)
			.filter(name => /\.(luau?|tsx?)$/.test(name) && !name.endsWith(".d.ts"))
			.map(name => [name.slice(0, name.indexOf(".")), join(folder, name)]),
	);

// Fills in `here` of each program: its Luau or its errors. One error keeps the whole project from being written, so refused
// programs are taken out and the others built again.
async function compileHere(name, chosen) {
	const refused = ({ expected }) => expected?.verdict === "refused";
	let left = [...chosen.filter(program => !refused(program)), ...(await buildHere(`${name}-refused`, chosen.filter(refused)))];
	for (let round = 0; left.length > 0; round++) {
		left = await buildHere(`${name}-${round}`, left);
	}
}

async function buildHere(name, chosen) {
	if (chosen.length === 0) {
		return [];
	}
	const folder = writeProject(name, chosen, { module: "preserve", moduleResolution: "bundler" });
	const { status, stdout, stderr } = await run(options.rbxtsc, ["build", "-p", folder, "--json"], { cwd: folder });
	if (status === 0) {
		for (const program of chosen) {
			program.here = built(folder, program);
		}
		return [];
	}
	const errors = new Map();
	for (const line of stdout.split("\n").filter(line => line.startsWith("{"))) {
		const { event, severity, code, file, message } = JSON.parse(line);
		const number = /src\/p(\d+)\//.exec(file)?.[1];
		if (event === "diagnostic" && severity === "error" && number) {
			errors.set(number, [...(errors.get(number) ?? []), { code, message }]);
		}
	}
	if (errors.size > 0) {
		for (const program of chosen) {
			const own = errors.get(String(program.number));
			program.here = own && { errors: own };
		}
		return chosen.filter(({ here }) => here === undefined);
	}
	// it crashed: look for the program that did it
	if (chosen.length === 1) {
		chosen[0].here = { errors: [{ code: "crash", message: `${stdout}${stderr}`.trim() }] };
		return [];
	}
	const half = chosen.length >> 1;
	return [...(await buildHere(`${name}a`, chosen.slice(0, half))), ...(await buildHere(`${name}b`, chosen.slice(half)))];
}

async function compileStock(stock, name, chosen) {
	if (chosen.length === 0) {
		return;
	}
	const typeRoots = ["node_modules/@rbxts"]; // roblox-ts 3.0.0 wants them in the project
	const folder = writeProject(`${name}-stock`, chosen, { module: "commonjs", moduleResolution: "node", downlevelIteration: true, typeRoots });
	cpSync(join(work, "node_modules"), join(folder, "node_modules"), { recursive: true });
	cpSync(join(work, "package.json"), join(folder, "package.json"));
	const list = join(folder, "programs.json");
	const names = refuses => chosen.filter(({ expected }) => Boolean(expected?.stockRefuses) === refuses).map(({ number }) => `p${number}`);
	writeFileSync(list, JSON.stringify({ programs: names(false), refusals: names(true) }));
	const { status, stdout, stderr } = await run(process.execPath, [join(tool, "stock.mjs"), stock, folder, list]);
	if (status !== 0) {
		fail(`roblox-ts failed:\n${stdout}${stderr}`);
	}
	const refused = JSON.parse(stdout.slice(stdout.lastIndexOf("\n") + 1));
	for (const program of chosen) {
		const errors = refused[`p${program.number}`];
		program.stock = errors ? { errors: errors.map(message => ({ message })) } : built(folder, program);
	}
}

// roblox-ts and Node answer the same every time, so what they said is kept for the next run
const answersFile = options["roblox-ts"] || options.show || random ? undefined : join(target, "compare", "answers.json");
const answers = answersFile && existsSync(answersFile) ? JSON.parse(readFileSync(answersFile, "utf8")) : {};
const { stdout: luneVersion } = spawnSync(options.lune, ["--version"], { encoding: "utf8" });
if (!luneVersion) {
	fail("Lune is missing: https://github.com/lune-org/lune/releases. Put it on the PATH, or give --lune.");
}
if (spawnSync(options.lune, ["run", "-"], { input: "@native local function f() end" }).status !== 0) {
	fail(`${luneVersion.trim()} can't read \`@native\`, which newer versions of Luau have. Use Lune 0.10.5 or newer: --lune <path>.`);
}
const asked = createHash("sha1").update(luneVersion);
for (const name of ["compare.mjs", "stock.mjs", "javascript.mjs", "prelude.js", "run.luau", "globals.d.ts", "../roblox-ts-commit", "../test-packages/package.json"]) {
	asked.update(readFileSync(join(tool, name)));
}
const keyOf = ({ code, extension }) => asked.copy().update(extension + code).digest("base64");

// ---- running them ----------------------------------------------------------------------------------------------------

const STUCK = 10000;
const unescape = text => Buffer.from(text.replace(/\\([0-9a-f]{2})/g, (_, code) => String.fromCharCode(parseInt(code, 16))), "latin1").toString("utf8");

// Runs jobs in one process, and in a new one after a program that hangs. Only one that hangs twice never ends: on a busy
// machine, or in some versions of Lune, it can also be the process.
async function runJobs(command, args, name, jobs) {
	const outputs = new Map();
	const hung = new Set();
	let left = jobs.map((job, number) => ({ ...job, number }));
	for (let round = 0; left.length > 0; round++) {
		const list = join(work, `${name}-${round}.json`);
		writeFileSync(list, JSON.stringify(left));
		const child = spawn(command, [...args, list], { stdio: ["ignore", "pipe", "pipe"] });
		let current, rest = "", errors = "", stuck = false, timer;
		const wait = time => {
			clearTimeout(timer);
			timer = setTimeout(() => ((stuck = true), child.kill("SIGKILL")), time);
		};
		wait(60000);
		child.stderr.setEncoding("utf8").on("data", text => (errors += text));
		child.stdout.setEncoding("utf8").on("data", text => {
			const lines = (rest + text).split("\n");
			rest = lines.pop();
			for (const line of lines) {
				const [, word, number, output] = /^(start|done) (\d+) ?(.*)$/.exec(line) ?? [];
				if (word) {
					wait(STUCK);
					current = Number(number);
				}
				if (word === "done") {
					outputs.set(current, unescape(output));
					current = undefined;
				}
			}
		});
		await new Promise((done, reject) => child.on("error", reject).on("close", done));
		clearTimeout(timer);
		if (stuck && !hung.has(current)) {
			hung.add(current);
		} else if (current !== undefined) {
			outputs.set(current, stuck ? "(never ends)" : `(crashes) ${errors.trim().split("\n")[0]}`);
		} else if (!left.some(({ number }) => outputs.has(number))) {
			fail(`${command} doesn't run the programs:\n${errors}`);
		}
		left = left.filter(({ number }) => !outputs.has(number));
	}
	return jobs.map((_, number) => outputs.get(number));
}

async function runLuau(name, sides) {
	sides = sides.filter(({ files }) => files);
	const outputs = await runJobs(options.lune, ["run", join(tool, "run.luau")], `${name}-luau`, sides.map(({ files, folder, include }) => ({ files, folder, include })));
	sides.forEach((side, i) => (side.output = tidy(outputs[i])));
}

async function runJavaScript(stock, name, chosen) {
	const outputs = await runJobs(process.execPath, [join(tool, "javascript.mjs"), stock], `${name}-js`, chosen.map(({ source }) => ({ files: source })));
	chosen.forEach((program, i) => (program.javascript = tidy(outputs[i])));
}

// what differs between the languages and says nothing about the compiler
function tidy(output) {
	return output
		.replace(/(?:\[string "[^"\n]*"\]|\b(?:main|RuntimeLib|Promise|[a-z]\w*)):\d+: /g, "@: ")
		.replace(/\bout\.p\d+\b/g, "out")
		.replace(/\b(?:table|function|thread|userdata): 0x[0-9a-f]+/g, text => `<${text.split(":")[0]}>`)
		.replace(/\[object \w+\]/g, "<table>")
		.replace(/(?:attempt to |invalid argument #|missing argument #|stack overflow|invalid value \(|(?:Type|Reference|Range)Error: ).*/g, "<runtime error>");
}

// ---- verdicts --------------------------------------------------------------------------------------------------------

const withoutPlaces = output => output.replaceAll("@: ", "");

// `@: ` stands for a position in the Luau, which JavaScript's errors don't have
const isAsJavaScript = ({ here, javascript }) => !here.errors && withoutPlaces(here.output) === withoutPlaces(javascript);

function judge(program) {
	const { here, stock } = program;
	const stockRefuses = stock.errors !== undefined;
	if (here.errors) {
		const codes = [...new Set(here.errors.map(({ code }) => code))].sort().join(", ");
		return { verdict: "refused", codes: stockRefuses ? codes : `only here, ${codes}`, stockRefuses };
	}
	const asJavaScript = isAsJavaScript(program);
	const asStock = here.output === stock.output;
	const verdict = asStock ? (asJavaScript ? "same" : "kept") : asJavaScript ? (stockRefuses ? "allowed" : "fixed") : "own";
	return { verdict, stockRefuses, ...(verdict === "own" && { output: here.output }) };
}

const needsReason = ({ verdict, codes }) => !["same", "refused"].includes(verdict) || codes?.startsWith("only here");

// ---- all of it -------------------------------------------------------------------------------------------------------

const started = Date.now();
const stock = await findStock();
rmSync(work, { recursive: true, force: true });
mkdirSync(work, { recursive: true });
process.on("exit", () => rmSync(work, { recursive: true, force: true, maxRetries: 5 }));
const packages = join(root, "tools", "test-packages", "node_modules", "@rbxts");
if (!existsSync(join(packages, "types"))) {
	fail("Run `just setup` first: it installs the types of Roblox.");
}
for (const name of ["types", "compiler-types"]) {
	cpSync(join(packages, name), join(work, "node_modules", "@rbxts", name), { recursive: true });
}
writeFileSync(join(work, "package.json"), '{ "private": true }');
cpSync(join(tool, "globals.d.ts"), join(work, "globals.d.ts"));
for (const { expected } of programs) {
	if (expected) {
		expected.stockRefuses = expected.verdict === "allowed" || (expected.verdict === "refused" && !expected.codes.startsWith("only here"));
	}
}

const jobs = Math.max(1, Number(options.jobs));
const size = Math.ceil(programs.length / jobs);
await Promise.all(
	Array.from({ length: Math.ceil(programs.length / size) }, async (_, i) => {
		const [name, chosen] = [`c${i}`, programs.slice(i * size, (i + 1) * size)];
		chosen.forEach(program => Object.assign(program, answers[keyOf(program)]));
		await compileHere(name, chosen);
		await runJavaScript(stock, name, chosen.filter(({ javascript }) => javascript === undefined));
		await runLuau(`${name}-here`, chosen.map(({ here }) => here));
		// where a random program does what JavaScript does, roblox-ts doesn't matter
		chosen.filter(program => random && isAsJavaScript(program)).forEach(program => (program.stock = program.here));
		const open = chosen.filter(({ stock }) => !stock);
		await compileStock(stock, name, open);
		await runLuau(`${name}-stock`, open.map(({ stock }) => stock));
	}),
);
if (answersFile) {
	for (const { stock: { errors, output }, javascript, ...program } of programs) {
		answers[keyOf(program)] = { stock: { errors, output }, javascript };
	}
	writeFileSync(answersFile, JSON.stringify(answers));
}

const counts = {};
const changed = [];
const same = (a, b) => a !== undefined && a.verdict === b.verdict && a.codes === b.codes && a.output === b.output;
for (const program of programs) {
	program.actual = judge(program);
	counts[program.actual.verdict] = (counts[program.actual.verdict] ?? 0) + 1;
	// a random program has no verdict yet: what counts is that it does neither what roblox-ts nor what JavaScript does
	const { verdict, codes } = program.actual;
	if (random ? verdict === "own" || codes?.match(/only here|crash/) : !same(program.expected, program.actual)) {
		changed.push(program);
	}
}

const indent = text => text.trimEnd().replace(/^/gm, "    ");
const side = ({ errors, output }) => (errors ? errors.map(({ code, message }) => `${code ? `${code}: ` : ""}${message}`).join("\n") : output || "(nothing)");
const describe = ({ verdict, codes }) => `${verdict}${codes ? ` ${codes}` : ""}`;
function report(program, all) {
	const { title, code, expected, actual, here, stock, javascript } = program;
	console.log(`\n### ${title}\n${expected ? `was ${describe(expected)}, is ` : ""}${describe(actual)}`);
	const parts = [["program", code]];
	if (all) {
		const luau = ({ files }) => files && Object.values(files).map(file => readFileSync(file, "utf8")).join("\n");
		parts.push(["Luau here", luau(here)], ["Luau of roblox-ts", luau(stock)]);
	}
	if (expected?.output !== undefined) {
		parts.push(["was", expected.output]);
	}
	parts.push(["here", side(here)], ["roblox-ts", side(stock)], ["JavaScript", javascript]);
	for (const [name, text] of parts) {
		if (text !== undefined) {
			console.log(`  ${name}:\n${indent(text)}`);
		}
	}
}

const unexplained = programs.filter(({ expected }) => expected && needsReason(expected) && !expected.reason);
if (options.update) {
	for (const program of changed) {
		const { stockRefuses, ...actual } = program.actual;
		program.expected = { ...actual, reason: needsReason(actual) || program.expected?.reason ? (program.expected?.reason ?? "?") : undefined };
	}
	for (const file of new Set(changed.map(({ file }) => file))) {
		const all = parse(file).map(program => changed.find(other => other.file === file && other.name === program.name) ?? program);
		writeFileSync(file, all.map(print).join("\n"));
	}
}
for (const program of options.show ? programs : changed) {
	report(program, options.show || changed.length < 10);
}
await Promise.all(readdirSync(work).map(name => rm(join(work, name), { recursive: true, force: true })));
console.log(`\n${programs.length} programs in ${Math.round((Date.now() - started) / 1000)} s: ${Object.entries(counts).map(([verdict, count]) => `${count} ${verdict}`).join(", ")}`);
if (unexplained.length > 0) {
	console.log(`${unexplained.length} without a reason: ${unexplained.map(({ title }) => title).join(", ")}`);
}
console.log(changed.length === 0 ? "Every verdict is as expected." : `${changed.length} changed${options.update ? " and written down" : ""}.`);
process.exitCode = (changed.length > 0 && !options.update) || unexplained.length > 0 ? 1 : 0;
