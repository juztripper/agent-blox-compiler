// A name that Luau reserves (`end`), can't have (`$value`, `größe`) or that hides a global of the compiled code (`type`,
// `table`) is an error in roblox-ts. Here the variable has another name in the Luau, wherever it is declared and used.
// Exports, properties and a class's `tostring` keep the name.
import until, { bump, end as last, error, local, not, repeat as nil, table, type } from "./namesModule";
import * as script from "./namesModule";
import React from "./react";

export function imports() {
	bump();
	return [until(), last(), new table().show(), tostring(table), error.while, local, not, nil, type, script.next];
}

export function variables() {
	const end = 1;
	const $value = 2;
	const größe = 3;
	const 日本 = 4;
	const [nil, { self, ...tostring }] = [5, { self: 6, a: 7 }] as [number, { self: number; a: number }];
	const string = `${end}${$value}`;
	const list = [end];
	list.push($value);
	const properties = { end, $value, größe, 日本 };
	return [string.upper(), list.size(), properties.end + properties.$value + properties.größe + 日本, nil, self, tostring.a];
}

export function parameters() {
	const call = (type: string, end = 3, ...repeat: number[]) => `${type}${end}${repeat.size()}`;
	const pattern = ({ type, end: then }: { type: number; end: number }, [local, not]: number[]) =>
		type + then + local + not;
	return [call("a"), call("b", 1, 2, 3), pattern({ type: 1, end: 2 }, [3, 4])];
}

// used before they are declared, and next to names that the new one could be
export function hoisted() {
	const read = () => end + type(2);
	const _end = 10;
	const end = 1;
	function type(n: number): number {
		return n === 0 ? _end : type(n - 1) + 100;
	}
	const value = { type: { end: [1, 2, 3] } };
	{
		const type = value.type;
		const end = type.end.filter((then) => then > 1);
		{
			const _type = 5;
			return [read(), end.size(), type.end.size(), _type];
		}
	}
}

export function written() {
	const seen: number[] = [];
	const see = (a: number, b: number, c: number) => seen.push(a, b, c);
	let end = 1;
	see(end, (end = 5), end);
	see(end, end++, end);
	let type: number | undefined;
	type ??= 9;
	const last = { type: 0 };
	[end, last.type] = [type, end];
	return [...seen, end, type, last.type];
}

class repeat {
	type: string;
	constructor(
		private end: number,
		readonly $id: string,
	) {
		$id += "!";
		this.type = `${end}${$id}${(() => end)()}`;
	}
	next() {
		const self = this;
		const then = (end: number) => self.end + end;
		return `${then(1)}${this.$id}`;
	}
	static nil = 1;
}

export function classes() {
	class type extends repeat {}
	const made = class then {
		static again() {
			return new then();
		}
	};
	const end = new type(1, "x");
	return [end.next(), end.type, repeat.nil, tostring(type), end instanceof repeat, made.again() instanceof made];
}

enum pairs {
	end = 1,
	$b,
}

namespace select {
	export const then = 1;
	export let type = 2;
	export function end() {
		type++;
		return then + type;
	}
	export namespace nil {
		export const or = 4;
	}
}

export function containers() {
	return [pairs.end, pairs.$b, pairs[2], select.then, select.end(), select.type, select.nil.or];
}

export function loops() {
	const read: Array<() => unknown> = [];
	for (let end = 0; end < 3; end++) {
		if (end === 1) end++;
		read.push(() => end);
	}
	for (let $i = 0; $i < 2; $i++) read.push(() => $i);
	for (const until of [7]) read.push(() => until);
	for (const [$k, end] of new Map([["k", 8]])) read.push(() => `${$k}${end}`);
	for (const [until] of "a b".gmatch("%a")) read.push(() => until);
	return read.map((nil) => nil());
}

export function generated() {
	function* next(then: number) {
		for (let end = 0; end < then; end++) yield end;
	}
	const list: number[] = [];
	for (const type of next(3)) list.push(type);
	return list;
}

export function elements() {
	const type = "t";
	const $Part = (props: { type?: string }) => <frame Name={props.type} />;
	return <$Part type={type} />;
}
