// What the benchmarks share: options, programs, tables.
import cp from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const BENCH = path.dirname(fileURLToPath(import.meta.url));
export const REPO = path.dirname(BENCH);
/** Everything that the benchmarks write. Git ignores it. */
export const WORK = path.join(REPO, "target", "bench");
export const NODE_MODULES = path.join(BENCH, "node_modules");
export const ROBLOX_TS = path.join(NODE_MODULES, "roblox-ts", "out", "CLI", "cli.js");

export function fail(message) {
	console.error(`bench: ${message}`);
	process.exit(1);
}

/** Reads `--name value` and `--name` by the types of the defaults, and prints `usage` for anything else. */
export function readOptions(usage, defaults) {
	const options = { ...defaults };
	const args = process.argv.slice(2);
	while (args.length) {
		const name = args.shift().replace(/^--/, "");
		if (!(name in defaults)) {
			console.error(usage);
			process.exit(name === "help" ? 0 : 2);
		}
		const kind = typeof defaults[name];
		if (kind !== "boolean" && !args.length) fail(`--${name} needs a value`);
		options[name] = kind === "boolean" ? true : kind === "number" ? Number(args.shift()) : args.shift();
		if (Number.isNaN(options[name])) fail(`--${name} needs a number`);
	}
	return options;
}

/** `10,100,1000` as numbers. */
export function readSizes(text) {
	const sizes = text.split(",").map(Number);
	if (sizes.some((size) => !(size >= 1))) fail("--sizes takes numbers from 1, with commas between them");
	return sizes;
}
/** The size that stands in the table where only one fits. */
export const middle = (sizes) => sizes[(sizes.length - 1) >> 1];

/** Our compiler: `--rbxtsc`, or what `just build` makes. */
export function findOurs(given) {
	const program = given || path.join(REPO, "target", "measure", process.platform === "win32" ? "rbxtsc.exe" : "rbxtsc");
	if (!fs.existsSync(program)) fail(`there is no ${program}. Run \`just build\`, or name a program with --rbxtsc.`);
	return path.resolve(program);
}

export function requireInstall() {
	if (!fs.existsSync(ROBLOX_TS)) fail("run `npm ci --prefix bench --ignore-scripts` first.");
}

/** What a program prints. Fails with its output if it does. */
export function run(program, args, options = {}) {
	const result = cp.spawnSync(program, args, { encoding: "utf8", maxBuffer: 1 << 28, ...options });
	if (result.error) fail(`could not start ${program}: ${result.error.message}`);
	if (result.status !== 0) fail(`${path.basename(program)} ${args.join(" ")} failed:\n${result.stdout}${result.stderr}`);
	return result.stdout;
}

export function median(values) {
	const sorted = [...values].sort((a, b) => a - b);
	const middle = sorted.length >> 1;
	return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
}
/** The mean for ratios: twice as fast and half as fast give 1. */
export const geomean = (values) => Math.exp(values.reduce((sum, x) => sum + Math.log(x), 0) / values.length);

export function table(head, rows) {
	const line = (cells) => `| ${cells.join(" | ")} |`;
	return [line(head), line(head.map((_, i) => (i ? "---:" : "---"))), ...rows.map(line)].join("\n");
}

/** The packages for a project that has none of its own. A junction needs no rights on Windows. */
export function linkNodeModules(project) {
	const link = path.join(project, "node_modules");
	if (!fs.existsSync(link)) fs.symlinkSync(NODE_MODULES, link, "junction");
}

/** Deletes a project, but not the packages behind such a link. */
export function removeProject(project) {
	const link = path.join(project, "node_modules");
	if (fs.lstatSync(link, { throwIfNoEntry: false })?.isSymbolicLink()) fs.unlinkSync(link);
	fs.rmSync(project, { recursive: true, force: true, maxRetries: 5 });
}

const git = (...args) => cp.spawnSync("git", args, { cwd: REPO, encoding: "utf8" }).stdout?.trim();

/** What a reader has to know about the numbers. Names no folder and no person. */
export function describeRun(programs) {
	const cpus = os.cpus();
	const changed = git("status", "--porcelain", "--", "crates", "bench") ? " with changes" : "";
	return {
		date: new Date().toISOString().slice(0, 10),
		commit: `${git("rev-parse", "--short=10", "HEAD") ?? "unknown"}${changed}`,
		machine: `${cpus[0]?.model.trim() ?? "unknown"}, ${cpus.length} threads, ${Math.round(os.totalmem() / 2 ** 30)} GB`,
		system: `${os.type()} ${os.release()} ${os.arch()}`,
		node: process.version,
		...programs,
	};
}
export const printRun = (info) =>
	Object.entries(info)
		.map(([name, value]) => `- ${name}: ${value}`)
		.join("\n");

/** Both compilers get the same project, except for two lines: roblox-ts takes no others, and TypeScript 7 dropped them. */
export const tsconfig = (side) => ({
	compilerOptions: {
		allowSyntheticDefaultImports: true,
		experimentalDecorators: true,
		forceConsistentCasingInFileNames: true,
		module: side === "ours" ? "preserve" : "commonjs",
		moduleDetection: "force",
		moduleResolution: side === "ours" ? "bundler" : "Node",
		noLib: true,
		outDir: "out",
		resolveJsonModule: true,
		rootDir: "src",
		strict: true,
		target: "ESNext",
		typeRoots: ["node_modules/@rbxts"],
		types: ["types", "compiler-types"],
	},
	include: ["src"],
});
