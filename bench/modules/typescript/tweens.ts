export type Easing = "linear" | "quadOut" | "backOut";

export interface Tween {
	readonly from: number;
	readonly to: number;
	readonly duration: number;
	readonly easing: Easing;
	readonly onUpdate: (value: number) => void;
	readonly onDone?: () => void;
}

const EASINGS: Record<Easing, (t: number) => number> = {
	linear: (t) => t,
	quadOut: (t) => 1 - (1 - t) * (1 - t),
	backOut: (t) => 1 + 2.70158 * (t - 1) ** 3 + 1.70158 * (t - 1) ** 2,
};

export class TweenQueue {
	private readonly queue: Tween[] = [];
	private elapsed = 0;

	add(...tweens: Tween[]): this {
		tweens.forEach((tween) => this.queue.push(tween));
		return this;
	}

	update(dt: number): boolean {
		let left = dt;
		while (left > 0) {
			const tween = this.queue[0];
			if (!tween) return false;
			const { from, to, duration, easing, onUpdate, onDone } = tween;
			this.elapsed += left;
			left = math.max(this.elapsed - duration, 0);
			const progress = duration > 0 ? math.min(this.elapsed / duration, 1) : 1;
			onUpdate(from + (to - from) * EASINGS[easing](progress));
			if (progress < 1) break;
			this.queue.shift();
			this.elapsed = 0;
			onDone?.();
		}
		return !this.queue.isEmpty();
	}
}
