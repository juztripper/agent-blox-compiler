// Finds dead links in our texts: files and headings of this repository, not the web. node tools/links.mjs
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { posix } from "node:path";

// git's names, because Windows and macOS would also open readme.md for README.md
const files = execFileSync("git", ["ls-files", "-co", "--exclude-standard", "--deduplicate"], { encoding: "utf8" }).trim().split("\n");
const texts = files.filter((file) => file.endsWith(".md") && !file.includes("/fixtures/"));
const isThere = (path) => path === "." || files.some((file) => file === path || file.startsWith(`${path}/`));
const withoutCode = (text) => text.replace(/^( *)(```+)[^]*?^\1\2/gm, "");

/** What a `#…` can name in a text: its headings as GitHub writes them, and `<a name="…">`. */
function places(file) {
	const text = withoutCode(readFileSync(file, "utf8")), seen = {};
	const headings = [...text.matchAll(/^#+ (.+)$/gm)].map(([, heading]) => {
		const name = heading.replace(/\[(.*?)\]\(.*?\)/g, "$1").toLowerCase().replace(/[^\p{L}\p{N} _-]/gu, "").trim().replaceAll(" ", "-");
		return (seen[name] = (seen[name] ?? -1) + 1) ? `${name}-${seen[name]}` : name;
	});
	return [...headings, ...[...text.matchAll(/<a (?:name|id)="(.+?)"/g)].map(([, name]) => name)];
}

const dead = [];
for (const file of texts) {
	const text = withoutCode(readFileSync(file, "utf8")).replace(/`[^`\n]*`/g, "");
	for (const [, a, b] of text.matchAll(/\]\(([^)\s]+)\)|(?:src|srcset|href)="([^"]+)"/g)) {
		const link = a ?? b, [path, place] = link.split("#");
		if (/^[a-z]+:/.test(link)) continue;
		const target = path ? posix.join(posix.dirname(file), path).replace(/\/$/, "") : file;
		if (!isThere(target)) dead.push(`${file}: ${link} does not exist`);
		else if (place && !places(target).includes(place)) dead.push(`${file}: ${link} has no such heading`);
	}
}
console.log(dead.length ? dead.join("\n") : `No dead links in ${texts.length} texts.`);
process.exitCode = dead.length ? 1 : 0;
