// See liveExports.ts.
export let count = 0;
export let step = 1;
step = 2;
export let read = () => "first";
let last = "a";
export { last as default };
export function change() {
	count += step;
	[last] = ["b"];
	read = () => "second";
}

export let early = 1;
early += 1;
export { early as alsoEarly };
