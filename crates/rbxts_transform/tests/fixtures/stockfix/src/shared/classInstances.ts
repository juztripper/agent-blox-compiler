// `new` takes the parameters of the constructor, and makes the instance with room for the fields that the constructors
// set. `or self` is only there for a constructor that returns a value.

class Animal {
	readonly tags: string[] = [];
	alive = true;
	owner?: string;
	constructor(
		readonly name: string,
		legs = 4,
		...tags: string[]
	) {
		if (legs > 4) this.owner = "nobody";
		for (const tag of tags) this.tags.push(tag);
	}
	describe() {
		return `${this.name} ${this.tags.join("+")} ${this.owner}`;
	}
}

class Dog extends Animal {
	tricks = 0;
}

class Puppy extends Dog {
	age: number;
	constructor(name: string) {
		super(name, 6, "small", "loud");
		this.age = this.tags.size();
	}
}

export function instances() {
	const puppy = new Puppy("Rex");
	return [
		new Animal("Cat", undefined, "soft").describe(),
		new Dog("Dog").describe(),
		puppy.describe(),
		puppy.age,
		puppy.tricks,
	];
}

// a field that no constructor has set is not there
export function fields() {
	const keys: string[] = [];
	for (const [key] of pairs(new Dog("Dog") as unknown as Record<string, unknown>)) keys.push(key);
	keys.sort();
	return keys;
}

class Shared {
	static made = 0;
	static first?: Shared;
	id = 0;
	constructor(id: number, reuse: boolean) {
		if (reuse && Shared.first) {
			return Shared.first;
		}
		Shared.made++;
		this.id = id;
		Shared.first ??= this;
	}
}

class Early {
	value = 1;
	constructor(stop: boolean) {
		if (stop) return;
		this.value = 2;
	}
}

export function returned() {
	return [
		new Shared(1, false).id,
		new Shared(2, false).id,
		new Shared(3, true).id,
		Shared.made,
		new Early(true).value,
		new Early(false).value,
	];
}

// a parameter with the name of the class, and patterns
class Point {
	sum: number;
	constructor(Point: number, { x, y }: { x: number; y: number }, [z]: [number]) {
		this.sum = Point + x + y + z;
	}
}

export function parameters() {
	return new Point(1, { x: 2, y: 3 }, [4]).sum;
}

// the block around a class stays where it needs locals of its own
const settings: { start?: number } = {};
class Counter {
	static start = (settings.start ??= 5);
	static {
		Counter.start += 1;
	}
	count = Counter.start;
}
const Anonymous = class {
	value = 3;
};

export function scoped() {
	return [new Counter().count, new Anonymous().value];
}
