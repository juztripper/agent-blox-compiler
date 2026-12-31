// Runs programs as JavaScript, one after another, each in a context of its own:
//     node javascript.mjs <roblox-ts's package, for its TypeScript> <file with the jobs>
// Writes the same lines as run.luau.
import { readFileSync, writeSync } from "node:fs";
import { createRequire } from "node:module";
import { join, resolve } from "node:path";
import vm from "node:vm";

const [stock, list] = process.argv.slice(2);
const ts = createRequire(join(resolve(stock), "package.json"))("typescript");
const prelude = new vm.Script(readFileSync(new URL("prelude.js", import.meta.url), "utf8"), { filename: "prelude.js" });

// a real module loads its imports first; TypeScript writes them as calls where they stand
const importsFirst = () => file => {
	const [imports, others] = [ts.isImportDeclaration, node => !ts.isImportDeclaration(node)].map(kind => file.statements.filter(kind));
	return ts.factory.updateSourceFile(file, [...imports, ...others]);
};

const MAX_LINES = 2000;
const MAX_SECONDS = 10000;

let write;
process.on("unhandledRejection", reason => write("unhandled:", reason));
process.on("uncaughtException", error => write("error:", error));

async function run({ files }) {
	const lines = [];
	const timers = [];
	let now = 0;
	const host = {
		writeLine(line) {
			if (lines.length <= MAX_LINES) {
				lines.push(lines.length === MAX_LINES ? "(more)" : line);
			}
		},
		later(callback, seconds) {
			const timer = { at: now + Math.max(seconds ?? 0, 1 / 60), callback };
			timers.push(timer);
			return timer;
		},
		stop(timer) {
			if (timers.includes(timer)) {
				timers.splice(timers.indexOf(timer), 1);
			}
		},
		time: () => now,
		TextEncoder,
		TextDecoder,
	};
	const context = vm.createContext({ host });
	const show = prelude.runInContext(context);
	write = (...values) => host.writeLine(values.map(show).join(" "));

	const modules = {};
	const load = name => {
		if (!modules[name]) {
			modules[name] = { exports: {} };
			const { outputText } = ts.transpileModule(readFileSync(files[name], "utf8"), {
				fileName: files[name],
				transformers: { before: [importsFirst] },
				compilerOptions: {
					target: ts.ScriptTarget.ESNext,
					module: ts.ModuleKind.CommonJS,
					experimentalDecorators: true,
					jsx: ts.JsxEmit.React,
				},
			});
			const code = `(function (exports, require, module) {${outputText}\n})`;
			vm.runInContext(code, context, { filename: `${name}.js` })(modules[name].exports, path => load(path.replace("./", "")), modules[name]);
		}
		return modules[name].exports;
	};
	try {
		load("main");
	} catch (error) {
		write("error:", error);
	}
	const settle = () => new Promise(done => setImmediate(done));
	await settle();
	while (timers.length > 0 && now < MAX_SECONDS) {
		const next = timers.reduce((first, timer) => (timer.at < first.at ? timer : first));
		timers.splice(timers.indexOf(next), 1);
		now = Math.max(now, next.at);
		try {
			next.callback();
		} catch (error) {
			write("error:", error);
		}
		await settle();
	}
	return lines.join("\n");
}

const escape = text =>
	Buffer.from(text, "utf8")
		.toString("latin1")
		.replace(/[^ -[\]-~]/g, char => `\\${char.charCodeAt(0).toString(16).padStart(2, "0")}`);

for (const job of JSON.parse(readFileSync(list, "utf8"))) {
	writeSync(1, `start ${job.number}\n`);
	const output = await run(job);
	writeSync(1, `done ${job.number} ${escape(output)}\n`);
}
process.exit(0);
