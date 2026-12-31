// Async functions have their names in stack traces and in the profiler. Luau only names a function where it is declared.
const names: string[] = [];

function note() {
	const [name] = debug.info(2, "n");
	names.push(name ?? "?");
}

async function declared(rounds: number): Promise<number> {
	note();
	return rounds;
}

const assigned = async (rounds: number) => {
	note();
	return rounds;
};

async function callsItself(rounds: number): Promise<number> {
	note();
	return rounds > 0 ? callsItself(rounds - 1) : rounds;
}

const useLater = () => later();

async function later() {
	note();
}

class Loader {
	private loaded = 0;
	readonly field = async () => {
		note();
		return ++this.loaded;
	};
	static readonly fixed = async () => note();
	async method(count: number) {
		note();
		return count + this.loaded;
	}
	static async make() {
		note();
		return new Loader();
	}
}

export const run = () => {
	names.clear();
	let sum = 0;
	const add = (value: number) => {
		sum += value;
	};
	declared(1).then(add);
	assigned(10).then(add);
	callsItself(1).then(add);
	useLater();
	const loader = new Loader();
	loader.field().then(add);
	loader.method(100).then(add);
	Loader.fixed();
	Loader.make();
	const inner = async () => {
		note();
		return 1000;
	};
	inner().then(add);
	return [names.join(" "), sum];
};
