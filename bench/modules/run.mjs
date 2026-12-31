#!/usr/bin/env node
// The 25 modules in Luau's command line program: written by hand, by roblox-ts and by ours. See bench/README.md.
import cp from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { describeRun, fail, findOurs, geomean, median, middle, printRun, readOptions, readSizes, run, table } from "../common.mjs";
import { buildModules, countLines, MODES, MODULES, SIDES } from "./build.mjs";
import { writeCli } from "./cli.mjs";

const options = readOptions(
	`usage: node bench/modules/run.mjs [options]
  --rbxtsc FILE     our compiler. Default: target/measure/rbxtsc, which \`just build\` makes
  --luau FILE       Luau's command line program. Default: luau on the PATH
  --luau-version V  its version, for the report: the program doesn't know it
  --only a,b        these modules
  --sizes 10,100    default: 10,100,1000
  --passes N        how often everything runs, each time in new processes. Default: 5
  --seconds S       how long a module, a size and the three versions together run in a pass. Default: 0.15
  --details         a table for every size, too
  --json FILE       writes every number of every pass`,
	{ rbxtsc: "", luau: "luau", "luau-version": "", only: "", sizes: "10,100,1000", passes: 5, seconds: 0.15, details: false, json: "" },
);
const rbxtsc = findOurs(options.rbxtsc);
const modules = options.only ? options.only.split(",") : MODULES;
for (const name of modules) if (!MODULES.includes(name)) fail(`there is no module ${name}: ${MODULES.join(", ")}`);
const sizes = readSizes(options.sizes);
if (!(options.passes >= 1)) fail("--passes takes a number from 1");
if (cp.spawnSync(options.luau, ["--help"]).error) fail("there is no luau. Get one from https://github.com/luau-lang/luau/releases, and name it with --luau.");

console.error("compiling the modules");
const root = buildModules(rbxtsc);
const script = writeCli(root);

// what[mode][module][size][side] = one number of each pass
const [times, ratios, garbage] = [{}, {}, {}];
const add = (what, mode, name, size, side, value) =>
	((((what[mode] ??= {})[name] ??= {})[size] ??= {})[side] ??= []).push(value);
for (let pass = 1; pass <= options.passes; pass++) {
	console.error(`pass ${pass} of ${options.passes}`);
	for (const name of modules) {
		for (const mode of MODES) {
			const flags = mode === "native" ? ["-O2", "--codegen"] : ["-O2"];
			const args = [...flags, path.basename(script), "-a", mode, name, options.seconds, pass === 1 ? 1 : 0, ...sizes];
			const output = run(options.luau, args.map(String), { cwd: path.dirname(script) });
			const rows = output.trim().split("\n").map((line) => line.trim().split("\t"));
			if (rows.length !== sizes.length * SIDES.length) fail(`${name} does not do the same in every version:\n${output}`);
			for (const [size, side, time, ratio, kb] of rows) {
				add(times, mode, name, size, side, Number(time));
				add(ratios, mode, name, size, side, Number(ratio));
				if (pass === 1) add(garbage, mode, name, size, side, Number(kb));
			}
		}
	}
}

const COMPILED = SIDES.slice(1);
const lines = {};
for (const name of modules)
	for (const side of SIDES) (lines[name] ??= {})[side] = countLines(path.join(root, "interpreted", side, "out", `${name}.luau`));

/** Times the hand-written one, over these sizes. */
const ratio = (mode, name, side, sizes) => geomean(sizes.map((size) => median(ratios[mode][name][size][side])));
/** The mean of the modules, and how far the one of a single pass was from it. */
function overall(mode, side, names, sizes) {
	const mean = geomean(names.map((name) => ratio(mode, name, side, sizes)));
	const passes = Array.from({ length: options.passes }, (_, i) =>
		geomean(names.flatMap((name) => sizes.map((size) => ratios[mode][name][size][side][i]))),
	);
	return `**${mean.toFixed(2)}** ±${Math.max(...passes.map((x) => Math.abs(x - mean))).toFixed(2)}`;
}
const kb = (value) => (value >= 100 ? value.toFixed(0) : value.toFixed(1));

function report(sizes) {
	const rows = modules.map((name) => [
		name,
		...MODES.flatMap((mode) => COMPILED.map((side) => ratio(mode, name, side, sizes).toFixed(2))),
		SIDES.map((side) => kb(garbage.interpreted[name][middle(sizes)][side][0])).join(" / "),
		SIDES.map((side) => lines[name][side]).join(" / "),
	]);
	const mean = (title, names) => {
		const sum = (side) => names.reduce((total, name) => total + lines[name][side], 0);
		rows.push([title, ...MODES.flatMap((mode) => COMPILED.map((side) => overall(mode, side, names, sizes))), "", SIDES.map(sum).join(" / ")]);
	};
	mean("**all**", modules);
	const quick = modules.filter((name) => name !== "asyncLoading");
	if (quick.length && quick.length < modules.length) mean("**all but asyncLoading**", quick);
	const head = MODES.flatMap((mode) => COMPILED.map((side) => (mode === "native" ? `${side}, native` : side)));
	return table(["", ...head, "KB", "lines"], rows);
}

const info = describeRun({
	luau: options["luau-version"] || "not named (--luau-version)",
	"roblox-ts": "3.0.0",
	passes: options.passes,
	sizes: sizes.join(", "),
});
console.log(`Time of the compiled modules, where the one written by hand takes 1. Less is better.
KB: garbage of a round of size ${middle(sizes)}. lines: of code. Both ${SIDES.join(" / ")}.

${report(sizes)}
`);
if (options.details) for (const size of sizes) console.log(`Size ${size}:\n\n${report([size])}\n`);
console.log(printRun(info));
if (options.json) fs.writeFileSync(options.json, `${JSON.stringify({ info, times, ratios, garbage, lines }, null, "\t")}\n`);
