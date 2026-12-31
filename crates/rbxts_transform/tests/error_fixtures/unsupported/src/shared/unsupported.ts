// Code that is refused, or that gets a warning. A comment `^ text` stands under the place, and `text` is in the message.
import { count, increment } from "./state";

// a variable can have any name, but this one says that a global of the name exists
declare const end: number;
print(end);
//    ^ Invalid Luau identifier!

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
