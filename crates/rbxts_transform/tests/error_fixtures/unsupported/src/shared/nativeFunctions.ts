export {};

declare function memo<T>(callback: T): T;

export function tags() {
	{
		/** @native */
//^ `@native` is for a function, and there is none right below it.
		const speed = 5;

		/** @native */
//^ Write it directly in front of the function
		const wrapped = memo(() => speed);

		/** @native */
//^ Write it above each method that should be native
		class Mover {
			speed = 5;
			/** @native */
			move() {}
		}

		/** @native */
//^ `@native` is for a function
		const [first, second] = [() => 1, () => 2];

		/** @native */
//^ `@native` is for a function
		new Mover().move();

		// @native
//^ Write `/** @native */` above the function.
		function commented() {}

		return [wrapped, Mover, first, second, commented];
	}
}
