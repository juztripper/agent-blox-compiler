#!/usr/bin/env node
// How long builds take with roblox-ts 3.0.0 and with ours. See bench/README.md.
import fs from "node:fs";
import path from "node:path";
import { describeRun, fail, findOurs, median, printRun, readOptions, requireInstall, ROBLOX_TS, table, WORK } from "../common.mjs";
import { fetchSlither, SLITHER } from "./games.mjs";
import { generate } from "./generate.mjs";
import { measure } from "./measure.mjs";
import { Watcher } from "./watch.mjs";

const options = readOptions(
	`usage: node bench/compile/run.mjs [options]
  --rbxtsc FILE       our compiler. Default: target/measure/rbxtsc, which \`just build\` makes
  --rounds N          default: 5
  --only NAME         slither or generated
  --features N        how large the generated project is: 27 files for each. Default: 60
  --own A,B           a project of yours instead: a folder that roblox-ts 3 builds, and a copy that ours builds
                      (docs/upgrading.md). out and include are deleted in both, and two files change and change back
  --no-watch          leaves watch mode out
  --json FILE         writes every number of every round`,
	{ rbxtsc: "", rounds: 5, only: "", features: 60, own: "", "no-watch": false, json: "" },
);
if (!(options.rounds >= 1)) fail("--rounds takes a number from 1");
const rbxtsc = findOurs(options.rbxtsc);
requireInstall();
const SIDES = ["roblox-ts", "ours"];
const command = {
	"roblox-ts": (project) => {
		// the one that the game itself names, if it does
		const own = path.join(project, "node_modules", "roblox-ts", "out", "CLI", "cli.js");
		return [process.execPath, fs.existsSync(own) ? own : ROBLOX_TS];
	},
	ours: () => [rbxtsc],
};

function sources(folder, files = []) {
	for (const entry of fs.readdirSync(folder, { withFileTypes: true })) {
		const file = path.join(folder, entry.name);
		if (entry.isDirectory()) sources(file, files);
		else if (/\.tsx?$/.test(file) && !file.endsWith(".d.ts")) files.push(file);
	}
	return files.sort();
}

/** The file that most files import, and one of middle size that a single file imports. */
function pickFiles(project) {
	const src = path.join(project, "src");
	const files = sources(src);
	const key = (file) => file.replace(/\.tsx?$/, "").replace(/[\\/]index$/, "");
	const byKey = new Map(files.map((file) => [key(file), file]));
	const importers = new Map(files.map((file) => [file, 0]));
	let lines = 0;
	for (const file of files) {
		const text = fs.readFileSync(file, "utf8");
		lines += text.split("\n").length - 1;
		const seen = new Set([file]);
		for (const [, name] of text.matchAll(/(?:from|import)\s*\(?\s*["']([^"']+)["']/g)) {
			const found = byKey.get(key(path.resolve(name.startsWith(".") ? path.dirname(file) : src, name)));
			if (!found || seen.has(found)) continue;
			seen.add(found);
			importers.set(found, importers.get(found) + 1);
		}
	}
	const byUse = [...importers].sort((a, b) => b[1] - a[1]);
	const canExport = (file) => !/^export =/m.test(fs.readFileSync(file, "utf8"));
	const modules = byUse.filter(([file, count]) => count > 0 && canExport(file));
	const leaves = modules
		.filter(([, count]) => count === modules.at(-1)[1])
		.map(([file]) => ({ file, size: fs.statSync(file).size }))
		.sort((a, b) => a.size - b.size || (a.file < b.file ? -1 : 1));
	return { files: files.length, lines, hub: modules[0][0], importers: modules[0][1], leaf: leaves[leaves.length >> 1].file };
}

const outFile = (project, file) =>
	path.join(project, "out", path.relative(path.join(project, "src"), file)).replace(/index\.tsx?$/, "init.ts").replace(/\.tsx?$/, ".luau");

function removeOutput(project) {
	for (const name of ["out", "include"]) fs.rmSync(path.join(project, name), { recursive: true, force: true, maxRetries: 5 });
	for (const name of fs.readdirSync(project)) if (name.endsWith(".tsbuildinfo")) fs.rmSync(path.join(project, name));
}

const projects = [];
if (options.own) {
	const folders = options.own.split(",").map((folder) => path.resolve(folder));
	if (folders.length !== 2 || !folders.every((folder) => fs.existsSync(path.join(folder, "src")))) fail("--own takes two folders that have a src");
	projects.push({ name: "own", folders });
} else {
	const folders = (name) => SIDES.map((side) => path.join(WORK, "compile", name, side));
	if (!options.only || options.only === "slither") {
		projects.push({ name: "slither", folders: folders("slither") });
		SIDES.forEach((side, i) => fetchSlither(projects.at(-1).folders[i], side));
	}
	if (!options.only || options.only === "generated") {
		projects.push({ name: "generated", folders: folders("generated") });
		SIDES.forEach((side, i) => generate(projects.at(-1).folders[i], side, options.features));
	}
	if (!projects.length) fail("--only takes slither or generated");
}

const ACTIONS = ["clean build", "again, no change", "after a change of one file", "after a change of the file most import"];
const WATCH = ["watch: save one file", "watch: save the file most import"];
const MEMORY = "memory of a clean build";
// every changed file, as it was
const originals = new Map();
const restore = () => {
	for (const [file, text] of originals) fs.writeFileSync(file, text);
};
process.on("exit", restore);
process.on("SIGINT", () => process.exit(130));

let edits = 0;
/** A line at the end that nobody imports. The file has to be written again, and whatever imports it checked. */
function edited(file) {
	if (!originals.has(file)) originals.set(file, fs.readFileSync(file, "utf8"));
	const marker = `benchEdit = ${++edits}`;
	return { text: `${originals.get(file)}\nexport const ${marker};\n`, marker };
}

for (const project of projects) {
	project.sides = SIDES.map((side, i) => {
		const folder = project.folders[i];
		return { side, folder, command: command[side](folder), ...pickFiles(folder) };
	});
	project.results = {};
	const add = (action, side, value) => ((project.results[action] ??= {})[side] ??= []).push(value);

	for (let round = 1; round <= options.rounds; round++) {
		console.error(`${project.name}: round ${round} of ${options.rounds}`);
		const turn = round % 2 ? project.sides : [...project.sides].reverse();
		for (const action of ACTIONS) {
			for (const { side, folder, command, leaf, hub } of turn) {
				const clean = action === ACTIONS[0];
				if (clean) removeOutput(folder);
				const file = action === ACTIONS[2] ? leaf : action === ACTIONS[3] ? hub : undefined;
				const edit = file && edited(file);
				if (edit) fs.writeFileSync(file, edit.text);
				const { ms, mb } = await measure([...command, "build"], folder, clean);
				add(action, side, ms);
				if (clean) add(MEMORY, side, mb);
				if (edit && !fs.readFileSync(outFile(folder, file), "utf8").includes(edit.marker)) fail(`${side} did not build the change`);
			}
		}
		restore();
	}

	if (!options["no-watch"]) {
		console.error(`${project.name}: watch mode`);
		// both wait at the same time, and answer one after the other
		const watchers = [];
		for (const { folder, command } of project.sides) {
			removeOutput(folder);
			watchers.push(new Watcher([...command, "-w"], folder));
			await watchers.at(-1).ready();
		}
		for (let round = 0; round <= options.rounds; round++) {
			for (const [i, action] of WATCH.entries()) {
				for (const which of round % 2 ? [0, 1] : [1, 0]) {
					const { side, folder, leaf, hub } = project.sides[which];
					const file = i ? hub : leaf;
					const { text, marker } = edited(file);
					await new Promise((resolve) => setTimeout(resolve, 1000));
					const ms = await watchers[which].save(file, text, outFile(folder, file), marker);
					// the first answers of a session are slower, with both
					if (round > 0) add(action, side, ms);
				}
			}
		}
		for (const watcher of watchers) watcher.stop();
		restore();
	}
}

const time = (ms) => (ms >= 9950 ? `${(ms / 1000).toFixed(1)} s` : ms >= 1000 ? `${(ms / 1000).toFixed(2)} s` : `${Math.round(ms)} ms`);
const memory = (mb) => `${mb} MB`;
const cell = (values, show) => `${show(median(values))} (${show(Math.min(...values))} to ${show(Math.max(...values))})`;

const starts = [];
for (let i = 0; i < 9; i++) starts.push((await measure([process.execPath, "-e", "0"], WORK)).ms);

for (const { name, sides, results } of projects) {
	const [{ files, lines, importers }] = sides;
	const about = name === "slither" ? `, ${SLITHER.url.replace(/\.git$/, "")} at ${SLITHER.commit.slice(0, 7)}` : "";
	console.log(`**${name}**${about}: ${files} files, ${lines} lines. ${importers} files import the one that most do.\n`);
	const rows = Object.entries(results).map(([action, { "roblox-ts": theirs, ours }]) => {
		const show = action === MEMORY ? memory : time;
		const ratio = median(theirs.map((value, i) => value / ours[i]));
		return [action, cell(theirs, show), cell(ours, show), ratio.toFixed(ratio < 10 ? 1 : 0)];
	});
	console.log(`${table(["", "roblox-ts", "ours", "roblox-ts / ours"], rows)}\n`);
}
const info = describeRun({
	"roblox-ts": "3.0.0",
	rounds: `${options.rounds}. The tables have medians, and from the smallest to the largest`,
	"starting Node alone": `${time(median(starts))}. The times of roblox-ts have it; \`npx rbxtsc\` adds it to ours`,
});
console.log(printRun(info));
if (options.json) {
	const plain = projects.map(({ name, sides: [{ files, lines, importers }], results }) => ({ name, files, lines, importers, results }));
	fs.writeFileSync(options.json, `${JSON.stringify({ info, projects: plain }, null, "\t")}\n`);
}
process.exit(0);
