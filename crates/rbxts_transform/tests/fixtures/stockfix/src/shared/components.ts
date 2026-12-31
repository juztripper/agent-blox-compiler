// Components that change while an element's children are made (`jsxComponentOrder`).

import React from "shared/react";

type Component = (props: { children?: unknown }) => React.Element;

export const A: Component = () => React.createElement("a");

export function B(props: { children?: unknown }) {
	return React.createElement("b");
}

export const registry: { Button: Component } = { Button: A };

export let Current: Component = A;

export function swap() {
	registry.Button = B;
	Current = B;
}

export function reset() {
	registry.Button = A;
	Current = A;
}

export class Shapes {
	public static readonly Fixed = A;
	public static Changing: Component = A;
}
