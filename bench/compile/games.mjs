// Fetches the open-source game that bench/compile builds. Its code is compiled and never run.
import fs from "node:fs";
import path from "node:path";
import { NODE_MODULES, run } from "../common.mjs";

/** The largest game under a free licence we know that roblox-ts 3.0.0 builds. Its lock file has roblox-ts 3.0.0. */
export const SLITHER = {
	url: "https://github.com/littensy/slither.git",
	commit: "56545f14df4d25d3df7e71fbaeff7b21cf8798a7",
};

/** What docs/upgrading.md says to change for TypeScript 7. The code stays as it is. */
function upgrade(config) {
	const options = config.compilerOptions;
	delete options.baseUrl;
	delete options.downlevelIteration;
	Object.assign(options, {
		module: "preserve",
		moduleResolution: "bundler",
		types: ["types", "compiler-types"],
		paths: { "*": ["./src/*"] },
	});
}

export function fetchSlither(project, side) {
	const ready = path.join(project, "node_modules", ".bench-ready");
	if (fs.existsSync(ready)) return;
	console.error(`fetching slither for ${side}`);
	fs.rmSync(project, { recursive: true, force: true });
	fs.mkdirSync(project, { recursive: true });
	const here = { cwd: project };
	run("git", ["init", "--quiet"], here);
	run("git", ["fetch", "--quiet", "--depth", "1", SLITHER.url, SLITHER.commit], here);
	run("git", ["-c", "core.autocrlf=false", "checkout", "--quiet", "FETCH_HEAD"], here);
	const pnpm = path.join(NODE_MODULES, "pnpm", "bin", "pnpm.cjs");
	run(process.execPath, [pnpm, "install", "--frozen-lockfile", "--ignore-scripts"], here);
	if (side === "ours") {
		const file = path.join(project, "tsconfig.json");
		const config = JSON.parse(fs.readFileSync(file, "utf8").replace(/^\s*\/\/.*$/gm, ""));
		upgrade(config);
		fs.writeFileSync(file, `${JSON.stringify(config, null, "\t")}\n`);
	}
	fs.writeFileSync(ready, "");
}
