#!/usr/bin/env node
// Runs the rbxtsc of this system, which is in a package of its own.
import { spawn } from "node:child_process";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";

function fail(message) {
	console.error(`agent-blox-compiler: ${message}`);
	process.exit(1);
}

const system = `${process.platform}-${process.arch}`;
const { optionalDependencies } = JSON.parse(readFileSync(new URL("package.json", import.meta.url), "utf8"));
// Windows on ARM runs programs for x64
const name = [system, system === "win32-arm64" && "win32-x64"]
	.map((x) => x && `agent-blox-compiler-${x}`)
	.find((x) => x && x in optionalDependencies);
if (!name) fail(`there is no program for ${system}. docs/installing.md says how to build one from source.`);
let program;
try {
	const folder = dirname(createRequire(import.meta.url).resolve(`${name}/package.json`));
	program = join(folder, process.platform === "win32" ? "rbxtsc.exe" : "rbxtsc");
} catch {
	fail(
		`the package ${name} is not installed. If the download was refused, allow github.com and *.githubusercontent.com. ` +
			`Otherwise install again without --omit=optional. If that changes nothing, delete node_modules first.`,
	);
}

const child = spawn(program, process.argv.slice(2), { stdio: "inherit" });
// a terminal's Ctrl+C reaches rbxtsc by itself; this only waits for it to end
process.on("SIGINT", () => {});
for (const signal of ["SIGTERM", "SIGHUP"]) process.on(signal, () => child.kill(signal));
child.on("error", (error) => fail(`could not start ${program}: ${error.message}`));
child.on("exit", (code) => process.exit(code ?? 1));
