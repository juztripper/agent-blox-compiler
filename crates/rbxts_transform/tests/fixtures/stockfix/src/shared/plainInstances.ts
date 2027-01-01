// A constructor that only sets fields gives their values to the table that `new` makes. Any other one is written into `new`
// where nothing else can call it. A constructor is only there for those that can: subclasses, which another file can have
// too.

import { Signal } from "./plainInstancesOther";

/** Waits between two uses of a skill. */
class Cooldowns {
	/** When each skill is ready, by its name. */
	private readyAt = new Map<string, number>();
	// how many were used
	used = 0;
	last?: string;

	/** Starts with every skill ready. */
	constructor(
		private readonly durations: Record<string, number>,
		readonly factor = 1,
	) {
		// nothing to start here
	}

	use(name: string, now: number) {
		if ((this.readyAt.get(name) ?? 0) > now) return false;
		this.readyAt.set(name, now + this.durations[name] * this.factor);
		this.used++;
		this.last = name;
		return true;
	}
}

export function cooldowns() {
	const cooldowns = new Cooldowns({ dash: 5 }, 2);
	return [cooldowns.use("dash", 0), cooldowns.use("dash", 9), cooldowns.use("dash", 10), cooldowns.used, cooldowns.factor];
}

class Empty {
	value() {
		return 1;
	}
}

export function empty() {
	return new Empty().value();
}

let made = 0;
const nextId = () => ++made;

// the values are made in the order in which they are written
class Ordered {
	first = nextId();
	second = nextId();
	third: number;
	constructor(readonly name: string) {
		this.third = nextId();
	}
}

export function ordered() {
	made = 0;
	const { first, second, third, name } = new Ordered("a");
	return [first, second, third, name];
}

// `new Tree` in the values of `Tree`
class Tree {
	readonly left?: Tree;
	readonly right?: Tree;
	constructor(readonly depth: number) {
		this.left = depth > 0 ? new Tree(depth - 1) : undefined;
		this.right = depth > 1 ? new Tree(depth - 2) : undefined;
	}
	size(): number {
		return 1 + (this.left?.size() ?? 0) + (this.right?.size() ?? 0);
	}
}

export function tree() {
	return new Tree(4).size();
}

// The constructor stays where something can call it.

class Base {
	list = [1];
	constructor(readonly size: number) {}
}
class Derived extends Base {
	own = this.size + this.list.size();
}
class Passed {
	constructor(readonly size: number) {}
	static itself() {
		return this;
	}
}
class DerivedFromValue extends Passed.itself() {}

export function subclasses() {
	class Loud extends Signal {
		constructor() {
			super("loud");
		}
	}
	return [new Derived(2).own, new Base(3).size, new DerivedFromValue(4).size, new Loud().name, new Signal("quiet").name];
}

// These need the instance, or do something else than to set fields once, so their constructors are written into `new`.

class ReadsItself {
	width = 2;
	area = this.width * 2;
	getWidth = () => this.width;
}
class WritesParameter {
	twice: number;
	constructor(value: number) {
		value *= 2;
		this.twice = value;
	}
}
class SetsTwice {
	constructor(public health: number) {
		this.health = math.max(health, 0);
	}
}
class Registers {
	static readonly all: Registers[] = [];
	id = 1;
	constructor() {
		Registers.all.push(this);
	}
}
class Named {
	other = 1;
	constructor(readonly Named: string) {}
}

export function others() {
	const reads = new ReadsItself();
	reads.width = 5;
	return [
		reads.area,
		reads.getWidth(),
		new WritesParameter(4).twice,
		new SetsTwice(-1).health,
		new Registers().id + Registers.all.size(),
		new Named("name").Named,
	];
}

// These stay as they are, because they return or count the functions around them.

class Returns {
	static last?: Returns;
	value = 1;
	constructor(reuse: boolean, early = false) {
		if (reuse && Returns.last) return Returns.last;
		if (early) return;
		this.value = 2;
		Returns.last = this;
	}
}
class Refuses {
	value = 1;
	constructor(value: number) {
		if (value < 0) error("negative", 3);
		this.value = value;
	}
}

export function kept() {
	const first = new Returns(false);
	return [first.value, new Returns(true) === first, new Returns(false, true).value, pcall(() => new Refuses(-1))[0]];
}
