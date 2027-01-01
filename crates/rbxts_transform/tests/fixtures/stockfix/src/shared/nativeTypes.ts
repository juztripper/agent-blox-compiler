//!native
// Parameters that hold a Vector3 have types, because Luau's native code takes operands for numbers otherwise.
interface Body {
	position: Vector3;
	velocity: Vector3;
	drag: number;
	name: string;
	part?: Part;
	parent?: Body;
}

const HALF = 0.5;

export function lerp(from: Vector3, to: Vector3, alpha: number) {
	return from.add(to.sub(from).mul(alpha));
}

// the fields that the function uses
export function step(bodies: Body[], dt: number) {
	for (const body of bodies) {
		body.velocity = body.velocity.mul(1 - body.drag * dt);
		body.position = body.position.add(body.velocity.mul(dt));
	}
	return bodies.map(({ position }) => position);
}

export function unpacked({ position, velocity }: Body, [first, second]: [Vector3, Vector3], seconds = 1) {
	return position.add(velocity.mul(seconds)).add(first).sub(second);
}

export function maybe(offset: Vector3 | undefined, base: Vector3, scale?: number) {
	return offset ? base.add(offset) : base.mul(scale ?? 2);
}

export function sum(places: ReadonlyMap<string, Vector3>, more: ReadonlyArray<{ at: Vector3 }>) {
	let total = Vector3.zero;
	places.forEach(place => (total = total.add(place)));
	for (const { at } of more) total = total.add(at);
	return total;
}

// Luau writes `0.5 * t` as `t * 0.5` if it knows that `t` is a number, so these have no types
export function fallen(from: Vector3, gravity: Vector3, t: number) {
	return from.add(gravity.mul(0.5 * t * t));
}
export function halfway(from: Vector3) {
	return HALF * from.X;
}

// nothing to gain: no types
export function spawned(position: Vector3, velocity: Vector3): Body {
	return { position, velocity, drag: 0, name: "body" };
}
export function total(a: number, b: number) {
	return a + b;
}
// Roblox's objects are no tables
export function touched(part: Part, by: Vector3) {
	return part.Position.add(by);
}

class Path {
	private length = 0;
	constructor(
		private readonly from: Vector3,
		to: Vector3,
	) {
		this.length = to.sub(from).X;
	}
	at(offset: Vector3, distance: number) {
		return this.from.add(offset.mul(distance / this.length));
	}
}

// fields of another kind are `any`, so that the type has every field that the function reads
interface Chaser extends Body {
	target?: Vector3;
	name: string;
	ready(): boolean;
}

function chase(body: Chaser, dt: number) {
	const { target } = body;
	if (target && body.ready()) body.velocity = body.velocity.add(target.sub(body.position).mul(dt));
	return body.velocity;
}

class Flock {
	private moved({ position, velocity }: Body, dt: number) {
		return position.add(velocity.mul(dt));
	}
	private static between(from: Vector3, to: Vector3) {
		return to.sub(from);
	}
	places(bodies: Body[], target: Vector3) {
		return bodies.map((body) => Flock.between(this.moved(body, 2), target));
	}
}

export const run = () => {
	const one = Vector3.one;
	const body = spawned(one, one);
	const wrong = (value: unknown) => value as Vector3;
	return [
		lerp(Vector3.zero, one, 0.5),
		step([body], 2)[0],
		unpacked(body, [one, one]),
		maybe(undefined, one),
		maybe(one, one),
		sum(new Map([["a", one]]), [{ at: one }]),
		fallen(one, one, 2),
		halfway(one),
		new Path(Vector3.zero, one).at(one, 3),
		// a value of another type works as without the types
		lerp(wrong(1), wrong(3), 0.5),
		maybe(wrong("5"), wrong(1)),
		pcall(lerp, wrong(undefined), one, 1)[0],
		total(1, 2),
		touched({ Position: one } as Part, one),
		new Flock().places([body], one)[0],
		chase({ ...spawned(one, one), target: one.mul(3), name: "a", ready: () => true }, 2),
		chase({ ...spawned(one, one), name: "b", ready: () => true }, 2),
	].map(value => tostring(value));
};
