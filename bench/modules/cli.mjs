// The modules for Luau's command line program, which knows nothing of Roblox.
import fs from "node:fs";
import path from "node:path";
import { fail } from "../common.mjs";
import { HERE, MODES, SIDES } from "./build.mjs";

/** `Vector3` is Luau's own vector type, which the program has under another name. */
function withoutRoblox(text, file) {
	const changed = text
		.replace(/Vector3\.zero/g, "vector.zero")
		.replace(/Vector3\.new\(/g, "vector.create(")
		.replace(/\(([^()]+)\)\.Magnitude/g, "vector.magnitude($1)")
		.replace(/\bVector3\b/g, "vector")
		.replace(/\bposition\.Y\b/g, "position.y")
		.replace(/^local TS = require\(.*\)$/m, `local TS = require("./include/RuntimeLib")`)
		.replace("require(script.Parent.Promise)", `require("./Promise")`);
	const left = changed.match(/\.Magnitude|\.[XYZ]\b|GetService\("ReplicatedStorage"\)/);
	if (left) fail(`${file} uses ${left[0]}, which bench/modules/cli.mjs doesn't replace`);
	return changed;
}

/** Copies what `buildModules` made to `target/bench/modules/cli`. */
export function writeCli(root) {
	const cli = path.join(root, "cli");
	const copy = (from, to, head = "") => {
		const text = fs.readFileSync(from, "utf8");
		fs.mkdirSync(path.dirname(to), { recursive: true });
		fs.writeFileSync(to, head + withoutRoblox(text, from));
	};
	for (const file of ["measure.luau", "drivers.luau", "cli/roblox.luau", "cli/bench.luau"])
		copy(path.join(HERE, file), path.join(cli, path.basename(file)));
	for (const mode of MODES) {
		for (const side of SIDES) {
			const from = path.join(root, mode, side);
			const to = path.join(cli, mode, side);
			for (const file of fs.readdirSync(path.join(from, "out"))) {
				const head = side === "hand" && file === "asyncLoading.luau" ? `local task = require("../../roblox").task\n` : "";
				copy(path.join(from, "out", file), path.join(to, file), head);
			}
			if (side === "hand") continue;
			for (const file of fs.readdirSync(path.join(from, "include"))) {
				if (!/\.luau?$/.test(file)) continue;
				const head = `local roblox = require("../../../roblox")\nlocal game, script, task = roblox.game, roblox.script, roblox.task\n`;
				copy(path.join(from, "include", file), path.join(to, "include", file), head);
			}
		}
	}
	return path.join(cli, "bench.luau");
}
