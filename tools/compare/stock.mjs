// Compiles the programs of a folder with roblox-ts, each on its own, in one TypeScript program:
//     node stock.mjs <roblox-ts's package> <project> <file with the names of the programs, those that it refuses apart>
// Luau goes to the project's `out`. Prints the errors of each program that is refused, as JSON.
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join, resolve } from "node:path";

const [stock, project, list] = process.argv.slice(2);
const require = createRequire(join(resolve(stock), "package.json"));
const load = path => require(join(resolve(stock), "out", path));
const { createProjectData } = load("Project/functions/createProjectData");
const { createProjectProgram } = load("Project/functions/createProjectProgram");
const { createPathTranslator } = load("Project/functions/createPathTranslator");
const { compileFiles } = load("Project/functions/compileFiles");
const { copyInclude } = load("Project/functions/copyInclude");
const { DEFAULT_PROJECT_OPTIONS } = load("Shared/constants");
const { DiagnosticService } = load("TSTransformer/classes/DiagnosticService");
const ts = require("typescript");

const data = createProjectData(resolve(project, "tsconfig.json"), { ...DEFAULT_PROJECT_OPTIONS });
copyInclude(data);
const builder = createProjectProgram(data);
const program = builder.getProgram();
const translator = createPathTranslator(builder, data);
const sources = resolve(project, "src").replaceAll("\\", "/");
const filesOf = new Map();
for (const file of program.getSourceFiles()) {
	if (!file.isDeclarationFile && file.fileName.startsWith(`${sources}/`)) {
		const name = file.fileName.slice(sources.length + 1).split("/")[0];
		filesOf.set(name, [...(filesOf.get(name) ?? []), file]);
	}
}

const refused = {};
const textOf = ({ code, messageText }) => (code > 0 ? `TS${code}: ` : "") + ts.flattenDiagnosticMessageText(messageText, "\n");

// One error stops roblox-ts, and nothing is written. So those before the refused program are built again without it,
// and then those after it.
function compile(names) {
	while (names.length > 0) {
		let errors, at;
		try {
			const files = names.flatMap(name => filesOf.get(name));
			errors = compileFiles(program, data, translator, files).diagnostics.filter(({ category }) => category === ts.DiagnosticCategory.Error);
			if (errors.length === 0) {
				return;
			}
			at = names.findIndex(name => filesOf.get(name).includes(errors[0].file));
			errors = errors.map(textOf);
		} catch (error) {
			DiagnosticService.flush();
			errors = [`crash: ${error.message}`];
			at = -1;
		}
		if (at < 0 && names.length > 1) {
			const half = names.length >> 1;
			compile(names.slice(0, half));
			names = names.slice(half);
			continue;
		}
		refused[names[Math.max(at, 0)]] = errors;
		compile(names.slice(0, Math.max(at, 0)));
		names = names.slice(Math.max(at, 0) + 1);
	}
}

const { programs, refusals } = JSON.parse(readFileSync(list, "utf8"));
compile(programs);
compile(refusals);
process.stdout.write(JSON.stringify(refused));
