// A private method that doesn't use `this` is a `local function` in front of the methods of its class, which Luau can
// inline. It stays a method where something else than a call names it.

import { keyOfOther, Other } from "./privateFunctionsOther";

export class Grid {
	private cells = new Map<number, string>();

	/** Where a cell is in the map. */
	private keyOf(x: number, z: number) {
		return this.row(z) + x;
	}

	private row(z: number) {
		return z * Grid.WIDTH;
	}

	private static readonly WIDTH = 100;

	set(x: number, z: number, value: string) {
		this.cells.set(this.keyOf(x, z), value);
		return this;
	}

	get(x: number, z: number) {
		return this.cells.get(this.keyOf(x, z));
	}
}

export function grid() {
	const grid = new Grid().set(1, 2, "a").set(2, 1, "b");
	return [grid.get(1, 2)!, grid.get(2, 1)!, grid.get(2, 2) === undefined];
}

export function kinds() {
	class Kinds<T extends defined> {
		static half(n: number) {
			return this.divide(n, 2) + Kinds.divide(n, 4);
		}
		private static divide(n: number, by: number) {
			return n / by;
		}
		static readonly quarter = Kinds.divide(1, 4);

		first = this.pick([1, 2], 1);
		constructor(private readonly items: T[]) {}

		private pick<U>(items: U[], index = 0) {
			return items[index];
		}
		private countTexts(text: string): number;
		private countTexts(...texts: string[]): number;
		private countTexts(...texts: string[]) {
			return texts.size();
		}
		private factorial(n: number): number {
			return n < 2 ? 1 : n * this.factorial(n - 1);
		}
		all() {
			const counts = ["a", "b"].map((text) => this.countTexts(text));
			return [this.pick(this.items), this.first, counts.size(), this.countTexts("a", "b"), this.factorial(4)] as const;
		}
	}
	return [Kinds.half(4), Kinds.quarter, ...new Kinds(["x"]).all()];
}

const outside = () => "outside";

export function names() {
	class Names {
		private outside() {
			return outside() + "!";
		}
		private double(n: number) {
			return n * 2;
		}
		private print(text: string) {
			return `<${text}>`;
		}
		run() {
			const double = this.double(1);
			const again = this.double(double);
			return [double, again, this.outside(), this.print("a")];
		}
	}
	class Same {
		private double(n: number) {
			return n * 20;
		}
		run() {
			return this.double(1);
		}
	}
	return [...new Names().run(), new Same().run()];
}

// each of these stays a method

export function readByName() {
	class ReadByName {
		private inBrackets(n: number) {
			return n + 1;
		}
		private byKey() {
			return "key";
		}
		run() {
			return this.inBrackets(1) + this.byKey();
		}
	}
	const key = "byKey";
	return [new ReadByName().run(), new ReadByName()["inBrackets"](2), new ReadByName()[key](), "inBrackets" in new ReadByName()];
}

export function readAtRunTime() {
	class Commands {
		private onJump() {
			return "jump";
		}
		private onRun() {
			return "run";
		}
		first() {
			return this.onJump() + this.onRun();
		}
		handle(name: string) {
			return (this as unknown as Record<string, () => string>)[`on${name}`]();
		}
	}
	return [new Commands().first(), new Commands().handle("Jump"), new Commands().handle("Run")];
}

export function readByAnotherFile() {
	const other = new Other();
	return [other.run(), other["readElsewhere"](1), other[keyOfOther]()];
}

export function callEachOther() {
	class Parity {
		private isEven(n: number): boolean {
			return n === 0 || this.isOdd(n - 1);
		}
		private isOdd(n: number): boolean {
			return n !== 0 && this.isEven(n - 1);
		}
		run() {
			return [this.isEven(3), this.isOdd(3)];
		}
	}
	return new Parity().run();
}

export function level() {
	class Checks {
		private refuse(text: string) {
			error(text, 2);
		}
		run() {
			return pcall(() => this.refuse("no"))[0];
		}
	}
	return new Checks().run();
}

export function replaced() {
	class Base {
		private name() {
			return "base";
		}
		run() {
			return this.name();
		}
	}
	class Replaced extends (Base as unknown as new () => { run(): string }) {
		name() {
			return "replaced";
		}
	}
	return new Replaced().run();
}
