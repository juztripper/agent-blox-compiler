// what the programs need besides the types of Roblox

// TypeScript looks for these when any program mentions them, and refuses every program if they are missing
interface Disposable {}
interface ImportMeta {}

// the elements in jsx.tsx
declare namespace JSX {
	type Element = string;
	interface ElementChildrenAttribute {
		children: {};
	}
	interface IntrinsicElements {
		frame: { [attribute: string]: unknown };
	}
}
