import { Base, Hidden } from "./privateFunctionsBase";

const Renamed = Hidden;

class Derived extends Renamed {
	step(value: number) {
		return value + 100;
	}
}

export const run = () => [new Base().run(), new Derived().run()];
