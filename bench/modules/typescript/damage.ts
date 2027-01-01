export type Element = "physical" | "fire" | "ice" | "poison";

export interface Hit {
	readonly element: Element;
	readonly amount: number;
	readonly critical?: boolean;
}

export interface Target {
	health: number;
	shield: number;
	armor: number;
	readonly resistances: Partial<Record<Element, number>>;
	readonly immunities: ReadonlySet<Element>;
}

export interface Damage {
	readonly dealt: number;
	readonly absorbed: number;
	readonly killed: boolean;
}

const CRITICAL_FACTOR = 1.75;
const MAX_RESISTANCE = 0.8;

function mitigate({ element, amount, critical }: Hit, target: Target): number {
	if (target.immunities.has(element)) return 0;
	let damage = critical ? amount * CRITICAL_FACTOR : amount;
	if (element === "physical") damage *= 100 / (100 + target.armor);
	const resistance = math.min(target.resistances[element] ?? 0, MAX_RESISTANCE);
	return math.max(damage * (1 - resistance), 0);
}

export function applyHit(target: Target, hit: Hit): Damage {
	const damage = mitigate(hit, target);
	const absorbed = math.min(target.shield, damage);
	const dealt = math.min(target.health, damage - absorbed);
	target.shield -= absorbed;
	target.health -= dealt;
	return { dealt, absorbed, killed: target.health <= 0 };
}

export function applyHits(target: Target, hits: readonly Hit[]): number {
	let total = 0;
	for (const hit of hits) {
		const { dealt, killed } = applyHit(target, hit);
		total += dealt;
		if (killed) break;
	}
	return total;
}
