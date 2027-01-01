// Is the compiler template (templates/compiler) up to date? It builds the version in Cargo.toml with our Rust version, and
// every page names that Rust version too. Run by crates/rbxts_cli/tests/template.rs, and by itself: node tools/test-template.mjs
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (file) => readFileSync(join(root, file), "utf8");
const find = (file, pattern) => [...read(file).matchAll(pattern)].map(([, found]) => found);
const [version] = find("Cargo.toml", /^version = "(.+)"$/gm), [rust] = find("rust-toolchain.toml", /^channel = "(.+)"$/gm);
let wrong = 0;
function expect(file, what, found, wanted) {
	for (const one of found.length ? found : ["nothing"]) if (one !== wanted) console.log(`${file}: ${what} is ${one}, and should be ${wanted}`), (wrong += 1);
}

const template = "templates/compiler/Cargo.toml";
expect(template, "the tag", find(template, /^rbxts_\w+ = \{.*tag = "(.+?)"/gm), `v${version}`);
expect(template, "the repository", find(template, /git = "(.+?)"/g), find("npm/package.json", /git\+(.+?)\.git/g)[0]);
expect("templates/compiler/rust-toolchain.toml", "Rust", find("templates/compiler/rust-toolchain.toml", /^channel = "(.+)"$/gm), rust);
for (const file of execFileSync("git", ["ls-files", "*.md"], { cwd: root, encoding: "utf8" }).trim().split("\n")) {
	const named = find(file, /(?:cargo \+|toolchain install )(\d[\d.]*)/g);
	if (named.length) expect(file, "Rust", named, rust);
}
process.exitCode = wrong ? 1 : 0;
