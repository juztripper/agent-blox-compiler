declare const list: Array<number>;
declare const names: ReadonlyArray<string>;
declare const pair: [number, string];
declare const map: Map<string, number>;
declare const set: Set<string>;
if (list.length > 0) print(names.length, pair.length);
print(list.slice(1), list.splice(0, 1), list.concat([1]), list.reverse());
print(list.at(-1), list.flat(), list.flatMap((n) => [n]), list.fill(0), list.lastIndexOf(1), list.keys());
print(list.reduceRight((a, b) => a + b, 0), list.findLast((n) => n > 1), list.entries(), list.toString());
names.push("a");
names.sort();
list.sort((a, b) => a - b);
if (map.size > 0) print(map.size + 1, set.size);
for (const key of map.keys()) print(key);
for (const value of map.values()) print(value);
for (const [key, value] of map.entries()) print(key, value);
print(set.values(), map.toString());
list.length = 0;
print(list?.length);
interface Item {
	price: number;
	name: string;
}
declare const items: Array<Item>;
items.sort((a, b) => a.price - b.price);
items.sort(function (first, second) {
	return second.price - first.price;
});
items.sort((a, b) => math.sign(a.price - b.price));
