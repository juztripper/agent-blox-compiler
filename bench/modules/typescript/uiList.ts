export interface Product {
	readonly id: string;
	readonly name: string;
	readonly price: number;
	readonly owned?: boolean;
}

export interface Element {
	readonly type: string;
	readonly props: Record<string, unknown>;
	readonly children: readonly Element[];
}

function createElement(className: string, props: Record<string, unknown>, ...children: Element[]): Element {
	return { type: className, props, children };
}

interface ShopProps {
	readonly products: readonly Product[];
	readonly coins: number;
	readonly selected?: string;
	readonly onBuy: (id: string) => void;
}

export function renderShop({ products, coins, selected, onBuy }: ShopProps): Element {
	return createElement(
		"ScrollingFrame",
		{ CanvasSize: products.size() * 60 },
		...products.map((product, index) =>
			createElement(
				"TextButton",
				{
					key: product.id,
					LayoutOrder: index,
					Text: product.owned ? "Owned" : `${product.name}: ${product.price}`,
					Selected: product.id === selected,
					Active: !product.owned && coins >= product.price,
					Activated: () => void onBuy(product.id),
				},
				createElement("UICorner", { CornerRadius: 8 }),
			),
		),
	);
}

/** The ids of the rows that have to be drawn again. */
export function changedRows(before: readonly Product[], after: readonly Product[]): string[] {
	const old = new Map(before.map((product) => [product.id, product] as const));
	return after
		.filter((product) => {
			const previous = old.get(product.id);
			return !previous || previous.price !== product.price || previous.owned !== product.owned;
		})
		.map((product) => product.id);
}
