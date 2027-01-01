// Compiles the modules with roblox-ts and with ours, once as they are and once for native code.
import fs from "node:fs";
import path from "node:path";
import { linkNodeModules, removeProject, REPO, requireInstall, ROBLOX_TS, run, tsconfig, WORK } from "../common.mjs";

export const HERE = path.join(REPO, "bench", "modules");
export const SIDES = ["hand", "roblox-ts", "ours"];
export const MODES = ["interpreted", "native"];
export const MODULES = fs.readdirSync(path.join(HERE, "typescript")).map((file) => file.replace(/\.ts$/, ""));

// what a live server does with every script, but Studio only with these
const directives = (mode, comment) => `${comment}!optimize 2\n${mode === "native" ? `${comment}!native\n` : ""}`;

/** Fills `target/bench/modules/<mode>/<side>`: the modules in `out`, and in `include` the runtime library. */
export function buildModules(rbxtsc) {
	requireInstall();
	const root = path.join(WORK, "modules");
	for (const mode of MODES) for (const side of SIDES) removeProject(path.join(root, mode, side));
	fs.rmSync(root, { recursive: true, force: true });
	for (const mode of MODES) {
		for (const side of SIDES) {
			const project = path.join(root, mode, side);
			const from = path.join(HERE, side === "hand" ? "hand" : "typescript");
			const to = path.join(project, side === "hand" ? "out" : "src");
			fs.mkdirSync(to, { recursive: true });
			for (const file of fs.readdirSync(from)) {
				const text = fs.readFileSync(path.join(from, file), "utf8");
				fs.writeFileSync(path.join(to, file), directives(mode, side === "hand" ? "--" : "//") + text);
			}
			if (side === "hand") continue;
			linkNodeModules(project);
			const tree = {
				$className: "DataModel",
				ReplicatedStorage: { Bench: { $className: "Folder", [mode]: { $className: "Folder", [side]: placeFolder(".", side) } } },
			};
			fs.writeFileSync(path.join(project, "default.project.json"), JSON.stringify({ name: "bench", tree }));
			fs.writeFileSync(path.join(project, "package.json"), `{ "name": "bench", "private": true }`);
			fs.writeFileSync(path.join(project, "tsconfig.json"), JSON.stringify(tsconfig(side)));
			if (side === "ours") run(rbxtsc, ["build"], { cwd: project });
			else run(process.execPath, [ROBLOX_TS, "build"], { cwd: project });
		}
	}
	return root;
}

/** The part of a Rojo project that holds one version of the modules. */
export function placeFolder(project, side) {
	const folder = { $className: "Folder", modules: { $path: `${project}/out` } };
	if (side !== "hand") folder.include = { $path: `${project}/include` };
	return folder;
}

/** Lines of code: no empty ones, no comments, no types (what the compilers write has none). */
export function countLines(file) {
	const lines = fs
		.readFileSync(file, "utf8")
		.split("\n")
		.map((line) => line.trim())
		.filter((line) => line && !line.startsWith("--"));
	let count = 0;
	for (let i = 0; i < lines.length; i++) {
		if (!/^(export )?type \w+/.test(lines[i])) {
			count++;
			continue;
		}
		// to the end of the type: brackets are closed and no `|` or `=` goes on
		let depth = 0;
		for (; i < lines.length; i++) {
			depth += (lines[i].match(/[({]/g) ?? []).length - (lines[i].match(/[)}]/g) ?? []).length;
			if (depth <= 0 && !lines[i].endsWith("=") && !lines[i + 1]?.startsWith("|")) break;
		}
	}
	return count;
}
