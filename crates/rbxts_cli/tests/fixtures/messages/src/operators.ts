declare const size: UDim2;
declare const range: NumberRange;
declare const position: Vector3;
declare const frame: CFrame;
declare const direction: vector;
print(size * 2, size - size, range + range, position * frame, frame / 2, frame * frame, 2 * position, 2 * direction);
declare const shop: { open(): void };
shop.close((item) => {
	function inner(part) {
		return part;
	}
	print(item, inner);
});
