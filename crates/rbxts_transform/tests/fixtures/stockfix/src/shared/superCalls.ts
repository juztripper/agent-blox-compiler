// A `super(…)` that isn't a statement of the constructor itself: roblox-ts set the properties of the class at the start of
// the constructor, before those of the base class that they read.
const label = "outer";

class Weapon {
	constructor(readonly damage: number) {}
}

export function branches() {
	class Sword extends Weapon {
		total = this.damage * 2;
		tag = label;
		constructor(
			big: boolean,
			readonly label = "own",
		) {
			const damage = big ? 10 : 5;
			if (big) {
				super(damage);
			} else super(damage);
			this.total += 1;
		}
	}
	const [big, small] = [new Sword(true), new Sword(false, "given")];
	return [big.total, big.tag, big.label, small.total, small.label];
}

export function inTry() {
	class Checked extends Weapon {
		half = this.damage / 2;
		constructor(damage: number) {
			try {
				if (damage < 0) throw "negative";
				super(damage);
			} catch {
				super(1);
			}
		}
	}
	return [new Checked(4).half, new Checked(-4).half];
}

export function asValue() {
	class Either extends Weapon {
		half = this.damage / 2;
		constructor(damage: number) {
			const me: unknown = damage > 1 ? super(damage) : super(0);
			assert(me === this);
		}
	}
	return [new Either(4).half, new Either(1).half];
}

// a class in the constructor has its own
export function inside() {
	class Outer extends Weapon {
		next = this.damage + 1;
		constructor(damage: number) {
			class Inner extends Weapon {
				twice = this.damage * 2;
				constructor() {
					super(damage);
				}
			}
			switch (damage) {
				case 1:
					super(100);
					break;
				default:
					super(new Inner().twice);
			}
		}
	}
	return [new Outer(1).next, new Outer(2).next];
}
