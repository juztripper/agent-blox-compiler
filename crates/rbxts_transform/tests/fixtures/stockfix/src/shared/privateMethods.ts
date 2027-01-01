// A private method is on the class like any other, also one that doesn't use `this`: a spec replaces it, a helper looks for
// it, and a class that TypeScript takes for something else extends it.
import { Base } from "./privateMethodsOther";

class Shop {
	private priceOf(count: number) {
		return count * 2;
	}
	total(count: number) {
		return this.priceOf(count);
	}
}

function spyOn(target: object, name: string) {
	const spy = { calls: 0 };
	(target as Record<string, unknown>)[name] = () => {
		spy.calls++;
		return 1;
	};
	return spy;
}

export function replacedByName() {
	const shop = new Shop();
	const before = shop.total(10);
	const spy = spyOn(shop, "priceOf");
	return [before, shop.total(10), spy.calls];
}

interface Priced {
	priceOf(count: number): number;
}
const hasPrices = (value: object): value is Priced => (value as Partial<Priced>).priceOf !== undefined;

export function found() {
	const shop: object = new Shop();
	return hasPrices(shop) ? shop.priceOf(4) : "missing";
}

class Loud extends Base {
	protected text() {
		return "loud";
	}
}

export const replacedBySubclass = () => new Loud().say();
