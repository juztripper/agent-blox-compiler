#!/usr/bin/env node
// Makes the npm packages of a release: one with the program of each system, and `agent-blox-compiler`, which names all of
// them by the address they are downloaded from. npm downloads only the one for its own system.
//   node npm/pack.mjs <programs> <out>
// <programs> has a folder for each system, such as rbxtsc-linux-x64 with rbxtsc in it.
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const NAME = "agent-blox-compiler";
const HOME = `https://github.com/juztripper/${NAME}`;
const NOTICES = ["LICENSE", "THIRD-PARTY-NOTICES.md", "licenses"];

export const version = () => /^version = "([^"]+)"/m.exec(fs.readFileSync(path.join(ROOT, "Cargo.toml"), "utf8"))[1];

/** Packs what `fill` writes into a folder as `<out>/<name>.tgz`. */
function pack(name, out, fill) {
	const work = fs.mkdtempSync(path.join(os.tmpdir(), "pack-"));
	const folder = path.join(work, "package");
	fs.mkdirSync(folder);
	const manifest = fill(folder);
	fs.writeFileSync(path.join(folder, "package.json"), JSON.stringify(manifest, null, "\t") + "\n");
	// Windows does not know which files are programs, and an archive that was unpacked has forgotten it
	for (const file of fs.readdirSync(folder)) if (file.startsWith("rbxtsc")) fs.chmodSync(path.join(folder, file), 0o755);
	const done = spawnSync("tar", ["-czf", path.resolve(out, `${name}.tgz`), "package"], { cwd: work, stdio: "inherit" });
	fs.rmSync(work, { recursive: true });
	if (done.status !== 0) throw new Error(`tar failed for ${name}`);
}

/** The package that a project installs. */
export function packMain(systems, out, address) {
	pack(NAME, out, (folder) => {
		for (const file of ["LICENSE", "README.md"]) fs.copyFileSync(path.join(ROOT, file), path.join(folder, file));
		fs.copyFileSync(path.join(ROOT, "npm", "rbxtsc.mjs"), path.join(folder, "rbxtsc.mjs"));
		const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, "npm", "package.json"), "utf8"));
		const programs = systems.map((system) => [`${NAME}-${system}`, `${address}/${NAME}-${system}.tgz`]);
		return { ...manifest, version: version(), optionalDependencies: Object.fromEntries(programs) };
	});
}

export function packSystem(system, program, out) {
	pack(`${NAME}-${system}`, out, (folder) => {
		for (const file of NOTICES) fs.cpSync(path.join(ROOT, file), path.join(folder, file), { recursive: true });
		fs.copyFileSync(program, path.join(folder, path.basename(program)));
		const [platform, cpu] = system.split("-");
		return {
			name: `${NAME}-${system}`,
			version: version(),
			description: `The program of ${NAME} for ${system}. Install ${NAME} instead`,
			license: "MIT",
			repository: { type: "git", url: `git+${HOME}.git` },
			os: [platform],
			cpu: platform === "win32" ? [cpu, "arm64"] : [cpu],
			...(platform === "linux" && { libc: ["glibc"] }),
			preferUnplugged: true,
		};
	});
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
	const [programs, out] = process.argv.slice(2);
	if (!out) throw new Error("usage: node npm/pack.mjs <programs> <out>");
	fs.mkdirSync(out, { recursive: true });
	const systems = fs.readdirSync(programs).filter((x) => x.startsWith("rbxtsc-")).map((x) => x.slice("rbxtsc-".length)).sort();
	if (systems.length === 0) throw new Error(`no folder rbxtsc-<system> in ${programs}`);
	for (const system of systems) {
		const folder = path.join(programs, `rbxtsc-${system}`);
		packSystem(system, path.join(folder, system.startsWith("win32") ? "rbxtsc.exe" : "rbxtsc"), out);
	}
	packMain(systems, out, `${HOME}/releases/download/v${version()}`);
	for (const file of fs.readdirSync(out)) console.log(file, `${(fs.statSync(path.join(out, file)).size / 1e6).toFixed(1)} MB`);
}
