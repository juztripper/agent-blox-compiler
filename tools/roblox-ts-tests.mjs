// Runs roblox-ts's own tests with rbxtsc: builds its tests project, runs it in Lune, and builds each file that has to
// be refused. `node tools/roblox-ts-tests.mjs [ref]`; needs git, npm, rojo and lune on the PATH, and `just build`.
// Without a ref it takes `tools/roblox-ts-commit`, the last commit whose changes are in this compiler.
import { spawn, spawnSync } from "node:child_process";
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { stripTypeScriptTypes } from "node:module";
import { availableParallelism } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const windows = process.platform === "win32";
const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const target = resolve(root, process.env.CARGO_TARGET_DIR ?? "target");
const rbxtsc = process.env.RBXTSC ?? join(target, "measure", windows ? "rbxtsc.exe" : "rbxtsc");
const checkout = join(target, "roblox-ts");
const tests = join(checkout, "tests");

function run(command, args, options = {}) {
	const { status, error } = spawnSync(command, args, { stdio: "inherit", ...options });
	if (error || status !== 0) {
		console.error(`${command} ${args.join(" ")} failed${error ? `: ${error.message}` : ""}`);
		process.exit(1);
	}
}

const readJson = file => JSON.parse(readFileSync(file, "utf8").replace(/^\s*\/\/.*$/gm, ""));
const writeJson = (file, value) => writeFileSync(file, JSON.stringify(value, undefined, "\t"));

const ref = process.argv[2] ?? readFileSync(join(root, "tools", "roblox-ts-commit"), "utf8").trim();
// always a new folder, and its repository by name: in one with a broken `.git`, such as a cache leaves behind, git would
// take the repository around it, which is ours, and check roblox-ts out over it
rmSync(checkout, { recursive: true, force: true, maxRetries: 5 });
mkdirSync(checkout, { recursive: true });
const git = (...args) => run("git", [`--git-dir=${join(checkout, ".git")}`, `--work-tree=${checkout}`, ...args], { cwd: checkout });
git("init", "-q");
git("fetch", "-q", "--depth", "1", "https://github.com/roblox-ts/roblox-ts", ref);
git("checkout", "-q", "--force", "FETCH_HEAD");
run("npm ci --no-audit --no-fund", [], { cwd: tests, shell: true });

// what docs/upgrading.md says to change
const config = readJson(join(tests, "tsconfig.json"));
const { downlevelIteration, baseUrl, ...options } = config.compilerOptions;
config.compilerOptions = {
	...options,
	module: "preserve",
	moduleResolution: "bundler",
	types: ["types", "compiler-types"],
	paths: { "*": [`./${baseUrl}/*`] },
};
writeJson(join(tests, "tsconfig.json"), config);

const flags = ["--allowCommentDirectives", "--optimizedLoops"];
const build = (project, options) => [["build", "-p", project, ...flags], { cwd: tests, ...options }];

// the files that must build
writeJson(join(tests, "tsconfig.run.json"), { extends: "./tsconfig.json", exclude: ["src/diagnostics"], references: config.references });
for (const folder of ["out", "include"]) {
	rmSync(join(tests, folder), { recursive: true, force: true });
}
run(rbxtsc, ...build("tsconfig.run.json"));
mkdirSync(join(tests, "out", "diagnostics"), { recursive: true });
run("rojo", ["build", tests, "-o", join(tests, "test.rbxl")]);
run("lune", ["run", join(tests, "runTestsWithLune.luau"), join(tests, "test.rbxl")]);

// the files that must not: each is named after its error, whose text is in our list when it is a plain one
const texts = new Map();
const list = readFileSync(join(root, "crates/rbxts_transform/src/shared/diagnostics.rs"), "utf8");
for (const [, name, quoted] of list.matchAll(/^ {8}(\w+) = \[\s*("(?:[^"\\]|\\.)*")/gm)) {
	const camelCase = name.replace(/_(\w)/g, (_, letter) => letter.toUpperCase());
	texts.set(camelCase, JSON.parse(quoted));
}
const errorOf = new Map();
// variables with these names get another one here, so the files build
const accepted = new Set(["noInvalidIdentifier", "noReservedIdentifier"]);
for (const file of readdirSync(join(tests, "src", "diagnostics")).filter(file => /\.tsx?$/.test(file))) {
	const name = file.split(".")[0];
	errorOf.set(file, accepted.has(name) ? undefined : name);
}
// these are built here (docs/differences.md): `list.push(...values)`
for (const file of ["noVarArgsMacroSpread.ts"]) {
	errorOf.set(file, undefined);
}

// roblox-ts keeps the code with a wrong LuaTuple in a table of its Jest tests. That file runs here with stand-ins for
// Jest and the compiler, which write each piece of code down: to be refused with an error, or to be built.
const table = readFileSync(join(tests, "compiler", "tupleReturns.test.ts"), "utf8").replace(/^import .*$/gm, "");
const addTableCase = (code, error) => {
	const file = `tupleReturns.${errorOf.size}.ts`;
	writeFileSync(join(tests, "src", "diagnostics", file), `export {};\n${code}`);
	errorOf.set(file, error);
};
const anything = new Proxy(() => anything, { get: () => anything });
const it = (_, test) => test();
it.each = rows => (_, test) => rows.forEach(row => test(...[row].flat()));
new Function(
	...["createTestProject", "it", "expect", "errors", "refused"],
	`${stripTypeScriptTypes(table)}
	function expectDiagnostic(code, error) { refused(prelude + code, error); }`,
)(
	() => ({ compileSource: code => (addTableCase(code), "") }),
	it,
	anything,
	new Proxy({}, { get: (_, name) => name }),
	addTableCase,
);
const failures = [];
// TypeScript 7 refuses these itself
const refusedByTypeScript = new Map([["noPrivateIdentifier.1.ts", "error TS18064"]]);

async function check(file, worker) {
	const project = `tsconfig.refuse-${worker}.json`;
	writeJson(join(tests, project), { extends: "./tsconfig.json", include: [`src/diagnostics/${file}`, "src/*.d.ts"] });
	const child = spawn(rbxtsc, ...build(project));
	let output = "";
	for (const stream of [child.stdout, child.stderr]) {
		stream.on("data", data => (output += data));
	}
	const status = await new Promise(done => child.on("close", done));
	const error = errorOf.get(file);
	const text = refusedByTypeScript.get(file) ?? texts.get(error);
	if (error === undefined) {
		if (status !== 0) {
			failures.push(`${file}: exit code ${status}, not 0\n${output}`);
		}
	} else if (status !== 1) {
		failures.push(`${file}: exit code ${status}, not 1\n${output}`);
	} else if (text !== undefined && !output.includes(text)) {
		failures.push(`${file}: not the error "${text}"\n${output}`);
	}
}

const waiting = [...errorOf.keys()];
await Promise.all(
	Array.from({ length: Math.min(8, availableParallelism()) }, async (_, worker) => {
		for (let file = waiting.shift(); file !== undefined; file = waiting.shift()) {
			await check(file, worker);
		}
	}),
);
console.log(`${errorOf.size - failures.length} of ${errorOf.size} files refused or built as in roblox-ts`);
for (const failure of failures) {
	console.error(`\n${failure}`);
}
process.exitCode = failures.length === 0 ? 0 : 1;
