--!strict
export type Product = { id: string, name: string, price: number, owned: boolean? }
export type Element = { type: string, props: { [string]: any }, children: { Element } }

local function createElement(type: string, props: { [string]: any }, ...: Element): Element
	return { type = type, props = props, children = { ... } }
end

type ShopProps = {
	products: { Product },
	coins: number,
	selected: string?,
	onBuy: (id: string) -> (),
}

local UiList = {}

function UiList.renderShop(props: ShopProps): Element
	local products, coins, selected, onBuy = props.products, props.coins, props.selected, props.onBuy
	local buttons: { Element } = table.create(#products) :: any
	for i, product in products do
		buttons[i] = createElement("TextButton", {
			key = product.id,
			LayoutOrder = i - 1,
			Text = if product.owned then "Owned" else `{product.name}: {product.price}`,
			Selected = product.id == selected,
			Active = not product.owned and coins >= product.price,
			Activated = function()
				onBuy(product.id)
			end,
		}, createElement("UICorner", { CornerRadius = 8 }))
	end
	return createElement("ScrollingFrame", { CanvasSize = #products * 60 }, table.unpack(buttons))
end

-- The ids of the rows that have to be drawn again.
function UiList.changedRows(before: { Product }, after: { Product }): { string }
	local old: { [string]: Product } = {}
	for _, product in before do
		old[product.id] = product
	end
	local changed = {}
	for _, product in after do
		local previous = old[product.id]
		if not previous or previous.price ~= product.price or previous.owned ~= product.owned then
			table.insert(changed, product.id)
		end
	end
	return changed
end

return UiList
