// Writes `licenses/`: the texts that go with every program that we give away. THIRD-PARTY-NOTICES.md says what is in there.
// Run it after a change of Cargo.lock: node tools/licenses.mjs. With --check it only says whether something is out of date.
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const cargo = (...args) => execFileSync("cargo", [...args, "--locked"], { cwd: root, encoding: "utf8", maxBuffer: 1e9 });
const SYSTEMS = ["x86_64-unknown-linux-gnu", "aarch64-unknown-linux-gnu", "aarch64-apple-darwin", "x86_64-apple-darwin", "x86_64-pc-windows-msvc"];
const read = (file) => readFileSync(file, "utf8").replace(/\r\n/g, "\n").replace(/[ \t]+$/gm, "").trim() + "\n";

// what is compiled into the program on one of the systems: not what only builds it
const used = new Set(
	SYSTEMS.flatMap((system) => cargo("tree", "-p", "rbxts_cli", "-e", "normal,no-proc-macro", "--target", system, "--prefix", "none", "-f", "{p}").match(/^\S+ v\S+/gm)),
);
const packages = JSON.parse(cargo("metadata", "--format-version", "1")).packages.filter((one) => used.has(`${one.name} v${one.version}`));
const isOf = (name) => (one) => one.source?.includes(name) ?? false;
const files = {};

const tsrs = join(dirname(packages.find(isOf("/tsrs")).manifest_path), "../..");
const copy = (file) => readFileSync(join(tsrs, file), "utf8").replace(/\r\n/g, "\n");
files["tsrs-LICENSE.txt"] = copy("LICENSE");
files["tsrs-NOTICE.txt"] = copy("NOTICE");
files["Go-LICENSE.txt"] = copy("licenses/Go-LICENSE");

/** The license texts of a package. Of several that one may choose from, it is MIT. */
function textsOf({ name, license, authors, repository, manifest_path }) {
	const folder = dirname(manifest_path);
	const all = readdirSync(folder).filter((file) => /^(licen[sc]e|unlicense|copying|copyright|notice)/i.test(file)).sort();
	const chosen = all.some((file) => /mit/i.test(file)) ? all.filter((file) => !/apache|unlicense|zlib/i.test(file)) : all;
	const texts = chosen.map((file) => read(join(folder, file)));
	if (name === "libmimalloc-sys2") texts.push(read(join(folder, "c_src/mimalloc3/LICENSE"))); // the allocator itself
	return texts.length ? texts : [`${license}. The package has no file with the text. By ${authors.join(", ") || "its contributors"}: ${repository}\n`];
}
const byText = new Map();
for (const one of packages.filter((one) => one.source && !isOf("/tsrs")(one))) {
	for (const text of textsOf(one)) byText.set(text, [...(byText.get(text) ?? []), `${one.name} ${one.version}`]);
}
const line = `\n${"=".repeat(80)}\n`;
files["rust-packages.txt"] =
	"The Rust packages in rbxtsc, and their licenses. tools/licenses.mjs writes this file.\nThe source of each: https://crates.io/crates/<name>\n" +
	[...byText].map(([text, names]) => [names.sort().join("\n"), text]).sort(([a], [b]) => (a < b ? -1 : 1)).map(([names, text]) => `${line}${names}\n${line}\n${text}`).join("");

const folder = join(root, "licenses");
const old = Object.keys(files).filter((file) => !existsSync(join(folder, file)) || readFileSync(join(folder, file), "utf8") !== files[file]);
if (process.argv.includes("--check")) {
	console.log(old.length ? `Out of date: ${old.join(", ")}. Run: node tools/licenses.mjs` : "licenses/ is up to date.");
	process.exitCode = old.length ? 1 : 0;
} else {
	mkdirSync(folder, { recursive: true });
	for (const file of old) writeFileSync(join(folder, file), files[file]);
	console.log(old.length ? `Wrote ${old.join(", ")}.` : "Nothing has changed.");
}
