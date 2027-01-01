// `super` is the base class by its own name, unless that name means something else in the class or can change.

import { Other } from "./baseNamesOther";
import * as others from "./baseNamesOther";

class Animal {
	constructor(readonly name = "animal") {}
	describe() {
		return `the ${this.name}`;
	}
	static made() {
		return "made";
	}
}

class Dog extends Animal {
	describe() {
		return [1].map(() => `${super.describe()}!`)[0];
	}
	static made() {
		return `${super.made()} dog`;
	}
}

export function named() {
	class Imported extends Other {
		value() {
			return super.value() + 1;
		}
	}
	const Constant = Dog;
	class OfConstant extends Constant {
		describe() {
			return `${super.describe()}?`;
		}
	}
	return [new Dog("dog").describe(), Dog.made(), new Imported().value(), new OfConstant("c").describe()];
}

export function nested() {
	class Outer extends Animal {
		describe() {
			class Inner extends Other {
				own = super.value();
				value() {
					return super.value() * 2;
				}
			}
			return `${super.describe()} ${new Inner().value()} ${new Inner().own}`;
		}
	}
	return new Outer("outer").describe();
}

export function computed() {
	class Keys extends Animal {
		count() {
			const counts = { [super.describe()]: 1 } as Record<string, number>;
			return counts["the keys"];
		}
	}
	class Makes extends Animal {
		base() {
			return Other;
		}
	}
	class MakesMore extends Makes {
		value() {
			class FromBase extends super.base() {
				value() {
					return super.value() + 1;
				}
			}
			return new FromBase().value();
		}
	}
	return [new Keys("keys").count(), new MakesMore("more").value()];
}

// these have a `local super`

export function hidden() {
	class Parameter extends Animal {
		constructor(Animal: string) {
			super(Animal);
		}
	}
	class Local extends Animal {
		describe() {
			const Animal = "local ";
			return Animal + super.describe();
		}
	}
	return [new Parameter("parameter").describe(), new Local("animal").describe()];
}

export function changing() {
	class First {
		value() {
			return 1;
		}
	}
	class Second {
		value() {
			return 2;
		}
	}
	let Base: typeof First = First;
	class Changing extends Base {
		value() {
			return super.value() * 10;
		}
	}
	Base = Second;
	class Member extends others.Other {
		value() {
			return super.value() * 10;
		}
	}
	return [new Changing().value(), new Base().value(), new Member().value()];
}
