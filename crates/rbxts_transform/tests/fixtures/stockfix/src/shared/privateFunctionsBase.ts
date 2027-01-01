// A class in another file extends this one through a variable of another type, so TypeScript doesn't see that it has a
// method with the name of a private one. That has to replace it, as in JavaScript.
export class Base {
	private step(value: number) {
		return value + 1;
	}
	private other(value: number) {
		return value * 2;
	}
	run() {
		return this.step(1) + this.other(1);
	}
}
export const Hidden = Base as unknown as new () => { run(): number };
