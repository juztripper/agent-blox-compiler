// Watch mode: how long after a save its Luau is there and the compiler says that it is done.
import cp from "node:child_process";
import fs from "node:fs";
import { fail } from "../common.mjs";

const TIMEOUT = 300_000;
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export class Watcher {
	#child;
	#output = "";
	#finished = 0;
	#lastFinish = 0;

	constructor([program, ...args], cwd) {
		this.#child = cp.spawn(program, args, { cwd, windowsHide: true });
		const read = (data) => {
			this.#output += data;
			const count = this.#output.match(/Found \d+ errors?/g)?.length ?? 0;
			if (count > this.#finished) this.#lastFinish = performance.now();
			this.#finished = count;
		};
		this.#child.stdout.on("data", read);
		this.#child.stderr.on("data", read);
		this.#child.on("error", (error) => fail(`could not start ${program}: ${error.message}`));
		this.#child.on("exit", (code) => {
			if (!this.stopped) fail(`watch mode ended with ${code}:\n${this.#output}`);
		});
	}

	async #until(condition) {
		const start = performance.now();
		while (!condition()) {
			if (performance.now() - start > TIMEOUT) fail(`watch mode did not answer:\n${this.#output}`);
			await wait(1);
		}
	}

	/** Until the first build is done. */
	async ready() {
		await this.#until(() => this.#finished > 0);
	}

	/** Saves `text`, and resolves to the milliseconds until `marker` is in `outFile` and the build says that it ended. */
	async save(file, text, outFile, marker) {
		// macOS can report one save twice, and then a second build of the last change still runs
		await this.#until(() => !/Starting [a-z ]*compilation[^\n]*\s*$/.test(this.#output));
		const before = this.#finished;
		const start = performance.now();
		fs.writeFileSync(file, text);
		let written = 0;
		await this.#until(() => {
			if (!written && fs.existsSync(outFile) && fs.readFileSync(outFile, "utf8").includes(marker)) written = performance.now();
			return written && this.#finished > before;
		});
		const errors = [...this.#output.matchAll(/Found (\d+) errors?/g)].at(-1)[1];
		if (errors !== "0") fail(`the change has errors:\n${this.#output.slice(-2000)}`);
		return Math.max(written, this.#lastFinish) - start;
	}

	stop() {
		this.stopped = true;
		this.#child.kill();
	}
}
