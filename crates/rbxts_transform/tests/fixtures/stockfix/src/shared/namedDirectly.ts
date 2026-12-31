// What an initializer needs statements for is written into the variable itself, where nothing in them has its name.
export function direct(list: number[]) {
	let count = 1;
	const old = count++;
	const doubled = list.map(value => value * 2);
	const found = list.find(value => value > 1);
	const either = count > 1 ? list.filter(value => value > 1) : [];
	const type = [...list, count];
	return [old, count, doubled.size(), found, either.size(), type.size()];
}

export function sameName(list: number[]) {
	const item = list.find(item => item > 1);
	const value = list.map(entry => {
		const value = entry + 1;
		return value;
	});
	const print = list.map(value => {
		const text = tostring(value);
		return text;
	});
	const tostring2 = 5;
	return [item, value[0], print[0], tostring2];
}

export function laterChanges(list: number[]) {
	const read: Array<() => number> = [];
	let kept = list.map((value, _, all) => {
		read.push(() => all.size());
		return value;
	});
	const get = () => kept.size();
	kept = [];
	let count = list.size();
	const next = () => {
		const now = count++;
		return () => now;
	};
	const first = next();
	const second = next();
	return [get(), read[0](), first(), second(), count];
}

export function selfReference() {
	const Made = class {
		static again() {
			return new Made();
		}
		value = 1;
	};
	const Other = class Inner {
		me() {
			return Inner;
		}
	};
	return [Made.again().value, new Other().me() === Other];
}
