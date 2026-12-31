// A component is read before the element's children are made. rbxts-rs 0.3.1 read the ones of an import after them.
import React from "shared/react";
import * as Components from "shared/components";
import { registry, Shapes } from "shared/components";

export function fromTable() {
	Components.reset();
	const element = <registry.Button>{[1].map(() => Components.swap()).size()}</registry.Button>;
	return element.tag === Components.A;
}

export function fromLet() {
	Components.reset();
	const element = <Components.Current>{[1].map(() => Components.swap()).size()}</Components.Current>;
	return element.tag === Components.A;
}

export function fromStatic() {
	Shapes.Changing = Components.A;
	const element = <Shapes.Changing>{[1].map(() => (Shapes.Changing = Components.B)).size()}</Shapes.Changing>;
	return element.tag === Components.A;
}

// these can't change, so they need no local
export function fixed() {
	return [
		<Components.B>{[1].map((n) => n + 1)}</Components.B>,
		<Shapes.Fixed>{[1].map((n) => n + 1)}</Shapes.Fixed>,
	].size();
}
