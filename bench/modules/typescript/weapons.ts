export abstract class Weapon {
	protected ammo: number;
	protected lastFired = -math.huge;
	protected static created = 0;

	constructor(
		public readonly name: string,
		protected readonly damage: number,
		protected readonly fireRate: number,
		protected readonly magazine: number,
	) {
		this.ammo = magazine;
		Weapon.created++;
	}

	canFire(now: number): boolean {
		return this.ammo > 0 && now - this.lastFired >= 1 / this.fireRate;
	}

	fire(now: number): number {
		if (!this.canFire(now)) return 0;
		this.ammo--;
		this.lastFired = now;
		return this.getDamage();
	}

	reload(): void {
		this.ammo = this.magazine;
	}

	getAmmo(): number {
		return this.ammo;
	}

	protected abstract getDamage(): number;
}

export class Rifle extends Weapon {
	constructor(name: string) {
		super(name, 22, 10, 30);
	}

	protected getDamage(): number {
		return this.damage;
	}
}

export class Shotgun extends Weapon {
	private readonly pellets = 8;

	constructor(name: string) {
		super(name, 9, 1.2, 6);
	}

	protected getDamage(): number {
		return this.damage * this.pellets;
	}
}

export class ChargeRifle extends Rifle {
	private charge = 0;

	addCharge(amount: number): void {
		this.charge = math.min(this.charge + amount, 1);
	}

	fire(now: number): number {
		const damage = super.fire(now) * (1 + this.charge * 2);
		this.charge = 0;
		return damage;
	}
}
