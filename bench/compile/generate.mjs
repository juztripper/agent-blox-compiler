// Writes a project with as many files as a large game: the 25 modules of bench/modules once for every feature, with
// imports between them, and for each feature a service on the server and a controller on the client that use them.
import fs from "node:fs";
import path from "node:path";
import { linkNodeModules, removeProject, REPO, tsconfig } from "../common.mjs";

const SOURCES = path.join(REPO, "bench", "modules", "typescript");

const feature = (index) => `feature${String(index).padStart(3, "0")}`;

/** A module of a feature: what it is in bench/modules, and a function that needs two others. */
function moduleText(text, names, index, which) {
	const imports = [`import { SETTINGS } from "../../settings";`];
	const calls = [];
	if (which > 0) {
		imports.push(`import { getPower as getNeighbourPower } from "./${names[which - 1]}";`);
		calls.push("getNeighbourPower(level - 1)");
	}
	if (index > 0) {
		const other = names[(which * 7 + index) % names.length];
		imports.push(`import { getPower as getEarlierPower } from "../${feature(index >> 1)}/${other}";`);
		calls.push("getEarlierPower(level - 1)");
	}
	return `${imports.join("\n")}

${text}
export function getPower(level: number): number {
	if (level <= 0) return SETTINGS.basePower;
	return ${["SETTINGS.powerPerLevel", ...calls].join(" + ")};
}
`;
}

const service = (index) => `import { Players } from "../globals";
import { Cooldowns } from "../shared/features/${feature(index)}/cooldowns";
import { applyHits, Hit, Target } from "../shared/features/${feature(index)}/damage";
import { addItem, countItem, createInventory, Inventory, Item } from "../shared/features/${feature(index)}/inventory";
import { rollLoot, LootEntry } from "../shared/features/${feature(index)}/loot";
import { startQuest, updateQuest, percentDone, Quest, QuestState } from "../shared/features/${feature(index >> 1)}/quests";
import { getPower } from "../shared/features/${feature(index)}/weapons";
import { SETTINGS } from "../shared/settings";

interface Session {
	readonly inventory: Inventory;
	readonly target: Target;
	quest: QuestState;
}

const LOOT: readonly LootEntry[] = [
	{ item: "ore", weight: 60, min: 1, max: 4 },
	{ item: "gem", weight: 5 },
];
const QUEST: Quest = { id: "${feature(index)}", goals: [{ kind: "collect", item: "ore", count: ${index + 5} }], reward: 10 };

export class Service${index} {
	private readonly sessions = new Map<Player, Session>();
	private readonly cooldowns = new Cooldowns(new Map([["roll", SETTINGS.rollCooldown]]), () => os.clock());
	private readonly items = new Map<string, Item>();

	start(): void {
		for (const id of ["ore", "gem"]) this.items.set(id, { id, maxStack: 50, weight: 1 });
		for (const player of Players.GetPlayers()) this.join(player);
		Players.PlayerAdded.Connect((player) => this.join(player));
		Players.PlayerRemoving.Connect((player) => {
			this.sessions.delete(player);
			this.cooldowns.forget(player.UserId);
		});
	}

	private join(player: Player): void {
		this.sessions.set(player, {
			inventory: createInventory(SETTINGS.slots),
			target: { health: 100, shield: 0, armor: getPower(2), resistances: { fire: 0.2 }, immunities: new Set() },
			quest: startQuest(QUEST),
		});
	}

	roll(player: Player): number {
		const session = this.sessions.get(player);
		if (!session || !this.cooldowns.use(player.UserId, "roll")) return 0;
		for (const { item, count } of rollLoot(LOOT, 3, 1, () => math.random())) {
			const known = this.items.get(item);
			if (!known) continue;
			const left = addItem(session.inventory, known, count);
			session.quest = updateQuest(QUEST, session.quest, { kind: "collected", item, amount: count - left });
		}
		return percentDone(QUEST, session.quest);
	}

	hit(player: Player, hits: readonly Hit[]): string {
		const session = this.sessions.get(player);
		if (!session) return "nobody";
		const dealt = applyHits(session.target, hits);
		return \`\${player.Name} took \${dealt} and has \${countItem(session.inventory, "ore")} ore\`;
	}
}
`;

const controller = (index) => `import { RunService, Workspace } from "../globals";
import { CameraShaker } from "../shared/features/${feature(index)}/cameraShake";
import { abbreviate, formatTime } from "../shared/features/${feature(index)}/formatting";
import { SpatialHash } from "../shared/features/${feature(index >> 1)}/spatialHash";
import { TweenQueue } from "../shared/features/${feature(index)}/tweens";
import { changedRows, Product, renderShop } from "../shared/features/${feature(index)}/uiList";
import { SETTINGS } from "../shared/settings";

export class Controller${index} {
	private readonly shaker = new CameraShaker();
	private readonly tweens = new TweenQueue();
	private readonly nearby = new SpatialHash(SETTINGS.cellSize);
	private products: readonly Product[] = [];
	private coins = 0;

	start(): void {
		RunService.RenderStepped.Connect((dt) => {
			this.tweens.update(dt);
			const camera = Workspace.CurrentCamera;
			if (camera && this.shaker.isShaking()) camera.CFrame = camera.CFrame.add(this.shaker.update(dt));
		});
	}

	setCoins(coins: number): void {
		const from = this.coins;
		this.tweens.add({ from, to: coins, duration: 0.4, easing: "quadOut", onUpdate: (value) => (this.coins = value) });
		if (coins < from) this.shaker.shake(0.5, 0.2);
	}

	setProducts(products: readonly Product[]): string[] {
		const changed = changedRows(this.products, products);
		this.products = products;
		return changed;
	}

	render(seconds: number): { title: string; rows: number } {
		const shop = renderShop({ products: this.products, coins: this.coins, onBuy: (id) => print(id) });
		return { title: \`\${abbreviate(this.coins)} (\${formatTime(seconds)})\`, rows: shop.children.size() };
	}

	countNear({ X, Z }: Vector3): number {
		return this.nearby.query(X, Z, SETTINGS.cellSize * 2).filter((body) => body.id > 0).size();
	}
}
`;

const main = (kind, name, count) => {
	const indexes = Array.from({ length: count }, (_, i) => i);
	return `${indexes.map((i) => `import { ${name}${i} } from "./${kind}${i}";`).join("\n")}

for (const part of [${indexes.map((i) => `new ${name}${i}()`).join(", ")}]) part.start();
`;
};

const GLOBALS = `export const Players = game.GetService("Players");
export const RunService = game.GetService("RunService");
export const Workspace = game.GetService("Workspace");
`;
const SETTINGS = `export const SETTINGS = {
	basePower: 1,
	powerPerLevel: 2,
	rollCooldown: 5,
	slots: 40,
	cellSize: 16,
} as const;
`;

/** Returns how many TypeScript files it wrote. */
export function generate(project, side, features) {
	removeProject(project);
	let count = 0;
	const write = (file, text) => {
		const to = path.join(project, file);
		fs.mkdirSync(path.dirname(to), { recursive: true });
		fs.writeFileSync(to, text);
		if (file.startsWith("src/")) count++;
	};
	const names = fs.readdirSync(SOURCES).map((file) => file.replace(/\.ts$/, ""));
	const texts = names.map((name) => fs.readFileSync(path.join(SOURCES, `${name}.ts`), "utf8"));
	for (let index = 0; index < features; index++) {
		texts.forEach((text, which) =>
			write(`src/shared/features/${feature(index)}/${names[which]}.ts`, moduleText(text, names, index, which)),
		);
		write(`src/server/service${index}.ts`, service(index));
		write(`src/client/controller${index}.ts`, controller(index));
	}
	write("src/globals.ts", GLOBALS);
	write("src/shared/settings.ts", SETTINGS);
	write("src/server/main.server.ts", main("service", "Service", features));
	write("src/client/main.client.ts", main("controller", "Controller", features));

	const config = tsconfig(side);
	Object.assign(config.compilerOptions, { incremental: true, tsBuildInfoFile: "out/tsconfig.tsbuildinfo" });
	write("tsconfig.json", JSON.stringify(config, null, "\t"));
	write("package.json", `{ "name": "generated", "private": true }`);
	const folder = (contents) => ({ $className: "Folder", ...contents });
	const tree = {
		$className: "DataModel",
		ReplicatedStorage: {
			include: { $path: "include", node_modules: folder({ "@rbxts": { $path: "node_modules/@rbxts" } }) },
			game: folder({ globals: { $path: "out/globals.luau" }, shared: { $path: "out/shared" } }),
		},
		ServerScriptService: { game: { $path: "out/server" } },
		StarterPlayer: { StarterPlayerScripts: { game: { $path: "out/client" } } },
	};
	write("default.project.json", JSON.stringify({ name: "generated", tree }, null, "\t"));
	linkNodeModules(project);
	return count;
}
