// Code that is refused, or that gets a warning. A comment `^ text` stands under the place, and `text` is in the message.
import { count, increment } from "./state";

/* 1 */ //!native
//      ^ Move it to the top of the file
/* 2 */ //!nativ
//      ^ Write `//!native`
/* 3 */ // !optimize 2
//      ^ Write `//!optimize`
/* 4 */ //! Native is a word, and this is no directive

// a variable can have any name, but this one says that a global of the name exists
declare const end: number;
print(end);
//    ^ Invalid Luau identifier!

// a Vector3 or an Instance is no table, also behind another type
interface Door extends Model {
	Handle: Part;
}
export const spread = (at: Vector3, door?: Door) => [{ ...at }, { open: true, ...door }];
//                                                     ^ Write out the members that you need
//                                                                            ^ is not allowed on Roblox types

export const symbolKey = { [Symbol.iterator]: 1 };
//                          ^ `Symbol` does not exist in Roblox

export class Target {
	made = new.target;
	//     ^ `new.target` is not supported
}

declare global {
	interface Disposable {}
	interface AsyncDisposable {}
	interface SymbolConstructor {
		readonly dispose: unique symbol;
		readonly asyncDispose: unique symbol;
	}
}
export async function use(resource: undefined) {
	using a = resource;
//  ^ `using` is not supported
	await using b = resource;
//  ^ `using` is not supported
	for (using c of [resource]) print(a, b, c);
	//   ^ `using` is not supported
}

// the exports table can only follow a variable under one name
export let once = 1;
//         ^ can only be exported under one name
once = 2;
export { once as twice };
export const changeOnce = () => once++;

// and only in the module that has it
increment();
export { count };
//       ^ `count` is copied when this module loads
export { count as counted } from "./state";
//       ^ `count` is copied when this module loads
/* all */ export * from "./state";
//        ^ `total` is copied when this module loads
