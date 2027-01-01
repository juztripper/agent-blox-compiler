#!/usr/bin/env node
// Writes the place for Roblox Studio that measures the 25 modules. See bench/README.md.
import fs from "node:fs";
import path from "node:path";
import { describeRun, fail, findOurs, middle, readOptions, readSizes, run, WORK } from "../common.mjs";
import { buildModules, countLines, HERE, MODES, MODULES, placeFolder, SIDES } from "./build.mjs";

const options = readOptions(
	`usage: node bench/modules/place.mjs [options]
  --rbxtsc FILE   our compiler. Default: target/measure/rbxtsc, which \`just build\` makes
  --rojo FILE     Rojo 7. Default: rojo on the PATH
  --output FILE   default: target/bench/bench.rbxl
  --seconds S     how long a module, a size and the three versions together run in a pass. Default: 0.08
  --passes N      default: 3
  --sizes 10,100  default: 10,100,1000`,
	{ rbxtsc: "", rojo: "rojo", output: path.join(WORK, "bench.rbxl"), seconds: 0.08, passes: 3, sizes: "10,100,1000" },
);
const output = path.resolve(options.output);
if (!/\.rbxlx?$/.test(output)) fail("--output has to end with .rbxl or .rbxlx");
const sizes = readSizes(options.sizes);
const root = buildModules(findOurs(options.rbxtsc));

const script = path.join(root, "Bench");
fs.cpSync(path.join(HERE, "place", "Bench"), script, { recursive: true });
for (const file of ["measure.luau", "drivers.luau"]) fs.copyFileSync(path.join(HERE, file), path.join(script, file));
const lines = {};
for (const name of MODULES) {
	lines[name] = {};
	for (const side of SIDES) lines[name][side] = countLines(path.join(root, "interpreted", side, "out", `${name}.luau`));
}
const info = {
	commit: describeRun({}).commit,
	robloxTs: "3.0.0",
	modules: MODULES,
	lines,
	sizes,
	garbageSize: middle(sizes),
	seconds: options.seconds,
	passes: options.passes,
};
fs.writeFileSync(path.join(script, "info.json"), JSON.stringify(info));

// Studio compiles for debugging, a live server doesn't. The runtime library says nothing about it itself.
const bench = { $className: "Folder" };
for (const mode of MODES) {
	bench[mode] = { $className: "Folder" };
	for (const side of SIDES) {
		bench[mode][side] = placeFolder(`${mode}/${side}`, side);
		const include = path.join(root, mode, side, "include");
		if (side === "hand") continue;
		for (const file of fs.readdirSync(include)) {
			if (!/\.luau?$/.test(file)) continue;
			const text = fs.readFileSync(path.join(include, file), "utf8");
			fs.writeFileSync(path.join(include, file), `--!optimize 2\n${text}`);
		}
	}
}
const project = path.join(root, "place.project.json");
const tree = {
	$className: "DataModel",
	// no character: only the table is on the screen
	Players: { $properties: { CharacterAutoLoads: false } },
	ReplicatedStorage: { Bench: bench },
	ServerScriptService: { Bench: { $path: "Bench" } },
};
fs.writeFileSync(project, JSON.stringify({ name: "bench", tree }, null, "\t"));
fs.mkdirSync(path.dirname(output), { recursive: true });
run(options.rojo, ["build", project, "--output", output]);
console.log(`${output}\nOpen it in Roblox Studio and press Play. The table is on the screen after a minute, and in Output.`);
