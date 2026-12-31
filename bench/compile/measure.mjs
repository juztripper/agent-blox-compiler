// Runs a program and says how long it took and how much memory it had at most, on every system without packages.
import cp from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { BENCH, fail, WORK } from "../common.mjs";

/** Compiled once, with the C# compiler that every Windows has. */
function windowsMeasure() {
	const source = path.join(BENCH, "compile", "measure.cs");
	const hash = crypto.createHash("sha256").update(fs.readFileSync(source)).digest("hex").slice(0, 12);
	const program = path.join(WORK, `measure-${hash}.exe`);
	if (!fs.existsSync(program)) {
		const compiler = path.join(process.env.WINDIR ?? "C:/Windows", "Microsoft.NET/Framework64/v4.0.30319/csc.exe");
		fs.mkdirSync(WORK, { recursive: true });
		cp.execFileSync(compiler, ["-nologo", "-optimize", `-out:${program}`, source], { stdio: "inherit" });
	}
	return program;
}

/** Resolves to `{ ms, mb }`. With `memory`, not on every run: it needs a helper on two systems. */
export function measure([program, ...args], cwd, memory = false) {
	const log = path.join(os.tmpdir(), `rbxts-bench-${process.pid}.log`);
	let command = [program, ...args];
	if (memory && process.platform === "win32") command = [windowsMeasure(), cwd, log, ...command];
	if (memory && process.platform === "darwin") command = ["/usr/bin/time", "-l", ...command];
	return new Promise((resolve) => {
		const start = performance.now();
		const child = cp.spawn(command[0], command.slice(1), { cwd, windowsHide: true });
		let output = "";
		let peak = 0;
		child.stdout.on("data", (data) => (output += data));
		child.stderr.on("data", (data) => (output += data));
		// the kernel keeps the highest value, so only what grows in the last moment is missed
		const look = () => {
			try {
				peak = Number(/VmHWM:\s*(\d+)/.exec(fs.readFileSync(`/proc/${child.pid}/status`, "utf8"))?.[1] ?? peak);
			} catch {}
		};
		const timer = memory && process.platform === "linux" ? setInterval(look, 5) : undefined;
		child.on("error", (error) => fail(`could not start ${command[0]}: ${error.message}`));
		let ms = 0;
		child.on("exit", () => {
			ms = performance.now() - start;
			clearInterval(timer);
		});
		child.on("close", (code) => {
			let mb = peak / 1024;
			if (memory && process.platform === "win32" && code === 0) {
				const result = JSON.parse(output);
				[ms, mb, code] = [result.wallMs, result.peakWsMiB, result.exit];
				output = fs.readFileSync(log, "utf8");
				fs.rmSync(log);
			}
			if (memory && process.platform === "darwin") mb = Number(/(\d+)\s+maximum resident/.exec(output)?.[1]) / 2 ** 20;
			if (code !== 0) fail(`${[program, ...args].join(" ")} failed:\n${output}`);
			resolve({ ms, mb: Math.round(mb) });
		});
	});
}
