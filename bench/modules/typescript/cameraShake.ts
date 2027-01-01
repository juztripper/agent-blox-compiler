interface Shake {
	readonly amplitude: number;
	readonly frequency: number;
	readonly duration: number;
	readonly seed: number;
	elapsed: number;
}

export class CameraShaker {
	private shakes: Shake[] = [];
	private nextSeed = 1;

	shake(amplitude: number, duration: number, frequency = 12): void {
		this.shakes.push({ amplitude, frequency, duration, seed: this.nextSeed++, elapsed: 0 });
	}

	update(dt: number): Vector3 {
		let offset = Vector3.zero;
		for (const shake of this.shakes) {
			shake.elapsed += dt;
			const { amplitude, frequency, duration, seed, elapsed } = shake;
			if (elapsed >= duration) continue;
			const fade = 1 - elapsed / duration;
			const time = elapsed * frequency;
			offset = offset.add(
				new Vector3(
					math.noise(time, seed, 0),
					math.noise(time, seed, 10),
					math.noise(time, seed, 20),
				).mul(amplitude * fade * fade),
			);
		}
		this.shakes = this.shakes.filter(({ elapsed, duration }) => elapsed < duration);
		return offset;
	}

	isShaking(): boolean {
		return this.shakes.size() > 0;
	}
}
