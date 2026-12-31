// `this` in a function that is assigned to a method is the object of the method. roblox-ts writes such a function without
// `self`, so that it reads the `self` around it, or `nil`, and refuses one with parameters.

interface Door {
	width: number;
	open?(): string;
	resize(by: number): number;
	touched?: (by: number) => number;
}

class Carpenter {
	width = 100;

	furnish(door: Door) {
		door.open = function () {
			return `open ${this.width}`;
		};
		door["resize"] = function (by) {
			this.width += by;
			return this.width;
		};
		// a callback stays one
		door.touched = function (by) {
			return by * 2;
		};
		return this.width;
	}
}

export function assigned() {
	const door: Door = { width: 4, resize: () => 0 };
	const before = [door.resize(1), door.open?.() ?? "none"];
	const width = new Carpenter().furnish(door);
	return [...before, width, door.open?.() ?? "none", door.resize(3), door.touched!(5), door.width];
}
