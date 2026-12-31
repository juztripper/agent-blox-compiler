// `/** @native */` above a function is Luau's `@native`. roblox-ts keeps it as a comment.

/** @native */
function declared(value: number) {
	return value + 1;
}

/**
 * Doubles it.
 * @native
 */
export const assigned = (value: number) => value * 2;

/** @native */
const later = async (value: number) => value;

/** @native */
function* counted(count: number) {
	for (let i = 0; i < count; i++) yield i;
}

/** @native */
function careful(value: number) {
	try {
		if (value > 1) throw "too much";
		return value;
	} catch {
		return -1;
	}
}

function overloaded(value: string): string;
/** @native */
function overloaded(value: number): string;
function overloaded(value: unknown) {
	return tostring(value);
}

class Mover {
	/** @native */
	readonly field = (value: number) => value + this.speed;
	/** @native */
	static readonly fixed = (value: number) => value;

	/** @native */
	constructor(private readonly speed: number) {}

	/** @native */
	move(value: number) {
		return value * this.speed;
	}

	/** Not @native, because it is called once. */
	static async make() {
		return new Mover(3);
	}
}

export const object = {
	/** @native */
	arrow: (value: number) => value - 1,
	/** @native */ method(value: number) {
		return value - 2;
	},
};

interface Handlers {
	/** @native */
	onHit?: (value: number) => number;
}

export const run = () => {
	const handlers: Handlers = {};
	/** @native */
	handlers.onHit = value => value * 10;
	const mover = new Mover(2);
	let sum = 0;
	for (const value of counted(3)) sum += value;
	later(5).then(value => (sum += value));
	Mover.make().then(made => (sum += made.move(100)));
	// a function with the tag stays one
	const list = [1, 2].map(/** @native */ value => value + 1);
	return [
		declared(1),
		assigned(2),
		careful(1),
		careful(2),
		overloaded(3),
		mover.field(1),
		Mover.fixed(4),
		mover.move(5),
		object.arrow(1),
		object.method(1),
		handlers.onHit(1),
		list[1],
		sum,
	];
};
