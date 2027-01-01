#!/usr/bin/env node
// Installs the packages of a release the way a project does, from a web server on this machine, and builds a small game.
//   node npm/try.mjs <packages> <system>
import { spawn } from "node:child_process";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { packMain, version } from "./pack.mjs";

const [packages, system] = process.argv.slice(2);
const work = fs.mkdtempSync(path.join(os.tmpdir(), "try compiler ")); // with spaces, as in many home folders
const served = path.join(work, "served");
const game = path.join(work, "game");
fs.cpSync(packages, served, { recursive: true });
fs.mkdirSync(path.join(game, "src"), { recursive: true });

const asked = [];
const server = http.createServer((request, response) => {
	const file = path.join(served, path.basename(request.url));
	asked.push(path.basename(request.url));
	if (fs.existsSync(file)) return void fs.createReadStream(file).pipe(response);
	response.writeHead(404).end();
});
await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
const address = `http://127.0.0.1:${server.address().port}`;
const systems = fs.readdirSync(packages).map((x) => /^agent-blox-compiler-(.+)\.tgz$/.exec(x)?.[1]).filter(Boolean);
packMain(systems, served, address);

// an empty cache of its own, so that everything is really downloaded
const env = { ...process.env, npm_config_cache: path.join(work, "cache"), NO_PROXY: "127.0.0.1", no_proxy: "127.0.0.1" };
/** Runs a command without blocking the server above. */
const run = (command, args) =>
	new Promise((resolve) => {
		const child = spawn(command, args, { cwd: game, shell: process.platform === "win32", env });
		let output = "";
		for (const stream of [child.stdout, child.stderr]) stream.on("data", (data) => (output += data));
		child.on("close", (code) => resolve({ code, output }));
	});
let failed = 0;
const expect = (what, good, output) => {
	console.log(`${good ? "ok  " : "FAIL"} ${what}`);
	if (!good) (failed++, console.log(output));
};
const write = (file, text) => fs.writeFileSync(path.join(game, file), text);

write("package.json", JSON.stringify({ name: "game", private: true, devDependencies: { "agent-blox-compiler": `${address}/agent-blox-compiler.tgz`, "@rbxts/compiler-types": "3.0.0-types.0", "@rbxts/types": "1.0.950" } }));
write("default.project.json", JSON.stringify({ name: "game", tree: { $className: "DataModel", ReplicatedStorage: { include: { $path: "include" }, game: { $path: "out" } } } }));
write("tsconfig.json", JSON.stringify({ compilerOptions: { allowSyntheticDefaultImports: true, noLib: true, strict: true, target: "ESNext", module: "preserve", moduleResolution: "bundler", moduleDetection: "force", typeRoots: ["node_modules/@rbxts"], types: ["types", "compiler-types"], rootDir: "src", outDir: "out" }, include: ["src"] }));
write("src/prices.ts", "export const prices = new Map([[\"apple\", 5]]);\nexport function total(names: ReadonlyArray<string>): number {\n\treturn names.reduce((sum, name) => sum + (prices.get(name) ?? 0), 0);\n}\n");

let step = await run("npm", ["install", "--ignore-scripts", "--no-audit", "--no-fund"]);
expect("npm install", step.code === 0, step.output);
for (const folder of [path.join(game, "node_modules"), path.join(work, "cache")]) fs.rmSync(folder, { recursive: true, force: true });
asked.length = 0;
step = await run("npm", ["ci", "--ignore-scripts", "--no-audit", "--no-fund"]);
expect("npm ci", step.code === 0, step.output);
expect(`it downloads the program for ${system} only`, asked.length === 2 && asked.includes(`agent-blox-compiler-${system}.tgz`), asked.join("\n"));
const notices = ["LICENSE", "THIRD-PARTY-NOTICES.md", "licenses/rust-packages.txt", "licenses/tsrs-NOTICE.txt"];
const missing = notices.filter((file) => !fs.existsSync(path.join(game, "node_modules", `agent-blox-compiler-${system}`, file)));
expect("the licenses of others come with it", missing.length === 0, missing.join("\n"));
step = await run("npx", ["--no-install", "rbxtsc", "--build-info"]);
expect(`the program starts and is ${version()}`, step.code === 0 && step.output.includes(version()), step.output);
step = await run("npx", ["--no-install", "rbxtsc"]);
const luau = path.join(game, "out", "prices.luau");
expect("it builds a game", step.code === 0 && fs.existsSync(luau) && fs.readFileSync(luau, "utf8").includes("function total(names)"), step.output);
write("src/wrong.ts", "export const wrong: number = \"text\";\n");
step = await run("npx", ["--no-install", "rbxtsc"]);
expect("a mistake stops it and has a place", step.code === 1 && /wrong\.ts/.test(step.output) && /TS2322/.test(step.output), step.output);

server.close();
fs.rmSync(work, { recursive: true, force: true });
process.exit(failed ? 1 : 0);
