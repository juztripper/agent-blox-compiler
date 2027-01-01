declare function load(): Promise<number>;
declare function open(name: string): Promise<{ gold: number }>;
export async function forgotten() {
	print(math.abs(load()));
	const gold: number = load();
	print(open("bob").gold, load() + 1, 1 - load());
	const save = open("ann");
	if (load() > gold) print(save.gold);
	if (gold < load()) print(1 + load(), load() * load());
	print(math.abs(open(
		"somebody with a name that is too long for one line of a hint",
	)));
	print(load().length, math.abs("1"));
}
