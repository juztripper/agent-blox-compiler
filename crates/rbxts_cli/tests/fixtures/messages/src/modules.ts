import defer * as deferred from "./other";
import source moduleSource from "./other";
import data from "./data.json" with { type: "json" };
import { other } from "./other" with { type: "module" };
export { other as again } from "./other" with { type: "module" };
import type { Other } from "./other" with { type: "module" };

print(deferred.other, moduleSource, data.a, other, {} as Other);
print(import.meta);
print(import.defer("./other"));
print(import("./other", { with: { type: "module" } }));
print(import("./data.json", { with: { type: "json" } }));

class Shape {
	constructor() {
		print(new.target);
	}
}
print(new Shape());
