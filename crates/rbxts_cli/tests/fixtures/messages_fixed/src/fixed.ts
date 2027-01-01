// What the hints of `../messages/expected.txt` say to write.
import { DataStoreService, HttpService, Players, ReplicatedStorage, RunService, Workspace } from "@rbxts/services";

declare const value: unknown;
declare const thing: { a: number };
declare const callback: () => void;
const seconds = 1;

// globals
print("a");
warn("a");
let thread = task.delay(seconds, callback);
task.cancel(thread);
thread = task.spawn(() => {
	while (true) {
		task.wait(seconds);
	}
});
task.defer(callback);
RunService.Heartbeat.Connect(callback);
print(math.floor(1.5), math.pi, math.random(), math.modf(1.5)[0], math.pow(2, 3), math.sqrt(1 ** 2 + 2 ** 2));
print(math.exp(1), 8 ** (1 / 3), math.log(8, 2));
print(HttpService.JSONEncode(thing), HttpService.JSONDecode("{}"));
for (const [key] of pairs(thing)) print(key);
for (const [, value] of pairs(thing)) print(value);
for (const [key, value] of pairs(thing)) print(key, value);
print({ ...thing, ...thing }, table.freeze({ ...thing }), new Map([["a", 1]]));
print(typeIs(value, "table"), [...[1]]);
const parsed = tonumber("1");
print(parsed, seconds !== seconds, seconds % 1 === 0, math.huge, -math.huge, 2 ** 53 - 1);
print(tostring(value), !!value, value !== undefined, 0 / 0, string.char(65));
print(os.time(), DateTime.now(), DateTime.now().UnixTimestampMillis, os.clock());
pcall(() => {
	throw "text";
});
if (RunService.IsServer()) {
	print(HttpService.RequestAsync({ Url: "https://example.com" }), DataStoreService);
}
print(new Instance("Frame"), table.clone(thing), HttpService.GenerateGUID(false), buffer.create(8), undefined);
print(Players.LocalPlayer, Workspace, ReplicatedStorage, script);

// arrays
const list = [3, 1, 2];
const names: ReadonlyArray<string> = ["b", "a"];
print(list.size(), names.size(), [...list], list.filter((_, i) => i >= 1 && i < 3));
print(list.remove(0), list.insert(0, 5), [...list, ...[1]], list[0], list[list.size() - 1], new Array(3, 0));
list.forEach((value, index) => print(value, index));
for (const value of list) print(value);
print(list.join(", "), [...names, "c"], ["c", ...names], [...names].sort(), list.sort((a, b) => a < b));
print(list.indexOf(1), [...list].sort());
const result: Array<number> = [];
const parts = (item: number) => [item, item];
[[1], [2, 3]].forEach((part) => result.push(...part));
list.forEach((item) => result.push(...parts(item)));
print(result);

// maps and sets
const map = new Map([["a", 1]]);
for (const [key] of map) print(key);
for (const [, value] of map) print(value);
for (const [key, value] of map) print(key, value);
for (const value of new Set(["a"])) print(value);
if (map.size() > 0) print(map.size() + 1);

// strings
const text = " Some text ";
const part = "text";
print(text.size(), text.upper(), text.lower(), text.gsub("^%s*(.-)%s*$", "%1")[0], text.sub(1, 1), text.byte(1)[0]);
print(text.gsub("^%s+", "")[0], text.gsub("%s+$", "")[0], text.sub(-1, -1), text.sub(2, 3));
print(text.find(part, 1, true)[0], text.find("%a")[0], text.find(part, 1, true)[0] !== undefined);
print(text.sub(1, part.size()) === part, text.sub(-part.size()) === part);
print(text.gsub("t", "d", 1)[0], text.gsub("t", "d")[0], text.match("%d+")[0]);
print(string.format("%05d", 12), " ".rep(3) + text, text + " ".rep(3), text.rep(2), text + part, text < part);
print(string.format("%.2f", seconds), tostring(seconds));

// Roblox
const position = new Vector3(1, 2, 3);
const frame = new CFrame(position);
print(position.add(position), position.sub(position), position.mul(2), position.div(2), frame.mul(position));
print(new UDim2().add(new UDim2()), new Color3(1, 1, 1), position.mul(-1));
export async function move(part: BasePart, start: () => Promise<Vector3>) {
	let place = await start();
	place = place.add(position);
	part.Position = part.Position.sub(position);
	part.Size = part.Size.mul(2);
	return (await start()).add(place);
}
const hit: Instance = new Instance("Part");
if (hit.IsA("BasePart")) print(hit.Position);
print(hit.FindFirstChild("Map"), hit.GetChildren(), hit.Parent, typeIs(value, "string"), typeOf(value));
hit.AncestryChanged.Connect(callback);
new Instance("Part").Parent = hit;
hit.Destroy();
try {
	callback();
} catch (problem) {
	print(tostring(problem));
}
const bound = (...args: Array<number>) => math.max(...args);
print(bound(1), {} as object);
print(new UDim2().sub(new UDim2()), frame.mul(frame), vector.create(1, 2, 3).mul(2));
interface Item {
	price: number;
	name: string;
}
declare const items: Array<Item>;
items.sort((a, b) => a.price < b.price);
declare function load(): Promise<number>;
declare function open(name: string): Promise<{ gold: number }>;
export async function remembered() {
	const gold: number = await load();
	print(math.abs(await load()), (await open("bob")).gold, (await load()) + gold);
}
