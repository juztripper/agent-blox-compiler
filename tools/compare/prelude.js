// What roblox-ts's types have and JavaScript doesn't, or has with another meaning. `host` comes from javascript.mjs.
"use strict";
(({ writeLine, later, stop, time, TextEncoder, TextDecoder }) => {
	const describe = value => {
		if (value === undefined || value === null) {
			return "nil";
		} else if (typeof value === "number") {
			return number(value);
		} else if (value instanceof Error) {
			return `${value.name}: ${value.message}`;
		} else if (typeof value === "object") {
			const own = value.toString;
			return own !== Object.prototype.toString && own !== Array.prototype.toString && typeof own === "function" ? value.toString() : "<table>";
		}
		return typeof value === "function" ? "<function>" : String(value);
	};
	// as Luau writes it
	const number = value => {
		if (Number.isNaN(value)) {
			return "nan";
		} else if (!Number.isFinite(value)) {
			return value > 0 ? "inf" : "-inf";
		} else if (Object.is(value, -0)) {
			return "-0";
		}
		const text = String(value);
		return Math.abs(value) >= 1e15 && !text.includes("e") ? value.toExponential().replace(/\.?0+e/, "e") : text;
	};
	const print = (...values) => writeLine(values.map(describe).join(" "));

	const define = (target, methods) => {
		for (const [name, value] of Object.entries(methods)) {
			Object.defineProperty(target, name, { value, configurable: true, writable: true });
		}
	};
	const sizeOf = prototype => Object.getOwnPropertyDescriptor(prototype, "size").get;
	const [mapSize, setSize] = [sizeOf(Map.prototype), sizeOf(Set.prototype)];
	const { join, sort } = Array.prototype;
	define(Array.prototype, {
		size() {
			return this.length;
		},
		isEmpty() {
			return this.length === 0;
		},
		clear() {
			this.length = 0;
		},
		insert(index, value) {
			this.splice(index, 0, value);
		},
		remove(index) {
			return this.splice(index, 1)[0];
		},
		unorderedRemove(index) {
			const value = this[index];
			if (index < this.length) {
				const last = this.pop();
				if (index < this.length) {
					this[index] = last;
				}
			}
			return value;
		},
		mapFiltered(callback) {
			return this.map((...args) => callback(...args)).filter(value => value !== undefined);
		},
		filterUndefined() {
			return this.filter(value => value !== undefined);
		},
		move(from, to, at, target = this) {
			this.slice(from, to + 1).forEach((value, i) => (target[at + i] = value));
			return target;
		},
		join(separator = ", ") {
			return join.call(this.map(describe), separator);
		},
		// the callback may say whether `a` comes before `b`
		sort(compare = (a, b) => a < b) {
			return sort.call(this, (a, b) => {
				const order = compare(a, b);
				return typeof order !== "boolean" ? order : order ? -1 : compare(b, a) ? 1 : 0;
			});
		},
	});
	define(Map.prototype, {
		size() {
			return mapSize.call(this);
		},
		isEmpty() {
			return mapSize.call(this) === 0;
		},
	});
	define(Set.prototype, {
		size() {
			return setSize.call(this);
		},
		isEmpty() {
			return setSize.call(this) === 0;
		},
	});
	// Luau counts bytes, from 1
	const [encoder, decoder] = [new TextEncoder(), new TextDecoder()];
	const slice = (values, i = 1, j = -1) =>
		values.slice(i < 0 ? Math.max(values.length + i, 0) : Math.max(i - 1, 0), j < 0 ? Math.max(values.length + j + 1, 0) : j);
	const CLASSES = { a: "A-Za-z", d: "0-9", l: "a-z", p: "!-\\/:-@\\[-`{-~", s: "\\s", u: "A-Z", w: "A-Za-z0-9", x: "0-9a-fA-F" };
	const pattern = (text, flags = "") => {
		let inSet = false;
		const source = text.replace(/%(.)|[-[\]\\/{}|]/g, (match, escaped, at) => {
			if (escaped) {
				const [set, negated] = [CLASSES[escaped.toLowerCase()], escaped !== escaped.toLowerCase()];
				return !set ? `\\${escaped}` : inSet ? set : `[${negated ? "^" : ""}${set}]`;
			} else if (match === "[" || match === "]") {
				inSet = match === "[";
				return match;
			}
			return match !== "-" ? `\\${match}` : inSet ? match : "*?";
		});
		return new RegExp(source, `${flags}s`);
	};
	const captures = match => (match ? (match.length > 1 ? match.slice(1) : [match[0]]) : [undefined]);
	const string = {
		size: text => encoder.encode(text).length,
		len: text => encoder.encode(text).length,
		sub: (text, i, j) => decoder.decode(slice(encoder.encode(text), i, j)),
		byte: (text, i = 1, j = i) => [...slice(encoder.encode(text), i, j)],
		upper: text => text.toUpperCase(),
		lower: text => text.toLowerCase(),
		reverse: text => [...text].reverse().join(""),
		rep: (text, times) => text.repeat(Math.max(times, 0)),
		find: (text, wanted, i = 1, plain = false) => {
			const rest = text.slice(i - 1);
			const match = plain ? { index: rest.indexOf(wanted), 0: wanted } : pattern(wanted).exec(rest);
			return !match || match.index < 0 ? [undefined] : [match.index + i, match.index + i + match[0].length - 1, ...(plain ? [] : match.slice(1))];
		},
		match: (text, wanted) => captures(pattern(wanted).exec(text)),
		gmatch: (text, wanted) => [...text.matchAll(pattern(wanted, "g"))].map(captures),
		gsub: (text, wanted, replacement, most = Infinity) => {
			let count = 0;
			const replaced = text.replace(pattern(wanted, "g"), (...args) => {
				if (count >= most) {
					return args[0];
				}
				count++;
				const groups = captures(args.slice(0, args.findIndex((arg, i) => i > 0 && typeof arg === "number")));
				if (typeof replacement === "function") {
					return replacement(...groups) ?? args[0];
				} else if (replacement instanceof Map) {
					return replacement.get(groups[0]) ?? args[0];
				}
				return String(replacement).replace(/%(\d|%)/g, (_, i) => (i === "%" ? "%" : i === "0" ? args[0] : groups[i - 1]));
			});
			return [replaced, count];
		},
		format: (text, ...values) =>
			text.replace(/%([-+0 #]*)(\d*)(?:\.(\d+))?([a-zA-Z%])/g, (_, flags, width, digits, kind) => {
				if (kind === "%") {
					return "%";
				}
				const value = values.shift();
				const written = {
					d: () => String(Math.trunc(value)),
					f: () => value.toFixed(digits ?? 6),
					q: () => JSON.stringify(value),
					s: () => describe(value),
					x: () => value.toString(16),
					X: () => value.toString(16).toUpperCase(),
				}[kind]();
				return flags.includes("-") ? written.padEnd(width) : written.padStart(width, flags.includes("0") ? "0" : " ");
			}),
	};
	for (const [name, method] of Object.entries(string)) {
		define(String.prototype, {
			[name](...args) {
				return method(String(this), ...args);
			},
		});
	}
	string.split = (text, separator) => text.split(separator);
	string.char = (...codes) => decoder.decode(new Uint8Array(codes));

	const next = (table, key) => {
		const entries = pairs(table);
		const i = key === undefined ? 0 : entries.findIndex(([other]) => other === key) + 1;
		return entries[i] ?? [undefined];
	};
	const pairs = table => {
		if (table instanceof Map) {
			return [...table];
		} else if (table instanceof Set) {
			return [...table].map(value => [value, true]);
		} else if (Array.isArray(table)) {
			return table.map((value, i) => [i + 1, value]).filter(([, value]) => value !== undefined);
		}
		return Object.entries(table).filter(([, value]) => value !== undefined);
	};
	const typeOf = value => {
		if (value === undefined || value === null) {
			return "nil";
		}
		return typeof value === "object" ? "table" : typeof value;
	};
	const range = function* (first, last, step = 1) {
		for (let i = first; step > 0 ? i <= last : i >= last; i += step) {
			yield i;
		}
	};
	const pcall = (callback, ...args) => {
		try {
			const value = callback(...args);
			return Array.isArray(value) && value.tuple ? [true, ...value] : [true, value];
		} catch (error) {
			return [false, error];
		}
	};
	const error = message => {
		throw message;
	};
	const task = {
		spawn(callback, ...args) {
			try {
				callback(...args);
			} catch (thrown) {
				print("error:", thrown);
			}
		},
		defer: (callback, ...args) => void Promise.resolve().then(() => callback(...args)),
		delay: (seconds, callback, ...args) => later(() => callback(...args), seconds),
		// nothing in JavaScript can wait
		wait: () => 0,
		cancel: stop,
	};
	Object.assign(Promise, { delay: seconds => new Promise(done => later(() => done(seconds), seconds)), try: callback => new Promise(done => done(callback())) });
	define(Promise.prototype, { andThen: Promise.prototype.then });

	Object.assign(globalThis, {
		print,
		warn: (...values) => print("warn:", ...values),
		tostring: describe,
		tonumber: value => {
			const result = typeof value === "string" && value.trim() === "" ? NaN : Number(value);
			return Number.isNaN(result) ? undefined : result;
		},
		typeOf,
		typeIs: (value, type) => typeOf(value) === type,
		type: typeOf,
		error,
		pcall,
		xpcall: (callback, handler, ...args) => {
			const result = pcall(callback, ...args);
			return result[0] ? result : [false, handler(result[1])];
		},
		assert: (value, message = "assertion failed!") => (value === undefined || value === false ? error(message) : undefined),
		select: (from, ...values) => (from === "#" ? values.length : values.slice(from - 1)),
		unpack: list => list,
		pairs,
		ipairs: list => list.map((value, i) => [i + 1, value]),
		next,
		identity: value => value,
		$tuple: (...values) => Object.defineProperty(values, "tuple", { value: true }),
		$range: range,
		task,
		wait: task.wait,
		spawn: task.spawn,
		delay: task.delay,
		tick: time,
		time,
		_G: {},
		math: {
			...Object.fromEntries(Object.getOwnPropertyNames(Math).map(name => [name, Math[name]])),
			huge: Infinity,
			pi: Math.PI,
			clamp: (value, low, high) => Math.min(Math.max(value, low), high),
			round: value => Math.sign(value) * Math.floor(Math.abs(value) + 0.5),
			fmod: (a, b) => a % b,
		},
		string,
		utf8: { char: (...codes) => String.fromCodePoint(...codes) },
		os: { clock: time, time: () => 0 },
	});
	return describe;
})(host);
