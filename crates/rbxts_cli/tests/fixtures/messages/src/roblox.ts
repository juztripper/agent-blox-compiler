declare const position: Vector3;
declare const frame: CFrame;
declare const size: UDim2;
declare const hit: Instance;
print(new Vector3(1, 2, 3) + position, position - position, position * 2, position / 2, frame * position, size + size);
print(-position);
print(Vector3.new(1, 2, 3), Instance.new("Part"), CFrame.new(), Color3.new(1, 1, 1));
print(new Part(), hit instanceof BasePart, hit instanceof Vector3);
print(Players.LocalPlayer, Workspace.Baseplate, workspace.Baseplate, script.Parent.Name, ReplicatedStorage);
print(hit.Position, hit.position, hit.Destory(), hit.onTouched);
hit.Changed.connect(() => {});
hit.addEventListener("touched", () => {});
game.GetService("Playrs");
print(typeof position === "string", typeof hit);
if (hit) wait(1);
try {
	print(1);
} catch (problem) {
	print(problem.message);
}
print(math.PI, table.insert([1], 2), nil, self, tostring(1).length, string.len("a"));
import { something } from "lodash";
import fs from "fs";
import missing from "@rbxts/not-installed";
import { local } from "./not-there";
print(React.createElement("frame"), useState(1));
import hidden from "@rbxts/services/not-there";
export async function move(part: BasePart, start: () => Promise<Vector3>) {
	let place = await start();
	place += position;
	part.Position -= position;
	part.Size *= 2;
	return (await start()) + place;
}
