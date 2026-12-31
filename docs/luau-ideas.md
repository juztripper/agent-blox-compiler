# Where hand-written Luau is still better

What could make the output faster or plainer, most worth first. The times are from 25 small game modules, written once in
TypeScript and once in Luau by hand, and run with Luau's own command line program. Over all of them our output takes 7 %
longer than the Luau written by hand, and 9 % in native code; that of roblox-ts 14 and 13 %. Measure in Roblox before you
take one of these.

| | worth | what to mind |
| --- | --- | --- |
| **A private method without `this` as a `local function`.** Luau never inlines a method. | 1.7 to 2 times faster where a small one runs in a hot loop, such as the key of a grid cell | It counts towards the 200 locals, has to stand above its callers, and is gone from the object. Until then: write such a helper as a function of the module |
| **Types of parameters that hold a `Vector3`, in files with `//!native`.** Without them Luau's native code expects numbers. | up to 2 times faster for vector arithmetic in native code, nothing elsewhere | Only `Vector3`, `number`, `boolean`, `string`, `buffer` and tables of these: a type that Luau misreads makes code slower |
| **The values of the fields in the table that `new` makes**, instead of `nil` and a call of the constructor. | making an object takes 1.5 to 2.9 times as long as by hand | Only for classes without `extends` whose constructor just sets fields. `Class.constructor` has to stay for subclasses in other files |
| **`Promise.all` that reads settled promises at once**, and `Promise.resolve` without an executor. | 5 to 10 times faster when hundreds of promises have settled already. Nothing beside a real request | Cancelling and unhandled errors |
| **`list.filter(f).size()` that only counts.** | 2 to 3 times faster, and no list | The callback can have effects, so `isEmpty()` can't stop early |
| **`...` for rest arguments that a callback in a loop passes on**, as in an event bus. | 8 % less time and no table | Known only after the callback is written into its loop |
| **Callbacks with an early `return`**, or with one long expression such as a JSX element, in their loop. | 0 to 30 % of the loop | `continue` for the `return`, but not in a loop of the callback; the 200 locals |
| **Names of async functions in stack traces**: `local function load() … end`, then `load = TS.async(load)`. | stack traces | One more line for each, and the local is no constant any more |
| **`_item` for `{ id }: Item`** instead of `_param`, and `local id, count = _item.id, _item.count` on one line. | looks only | A type without a name |
| **The name of the source file in the first line** instead of the version of roblox-ts. | looks only | Tools that compare with roblox-ts skip the line |
| **`list.filter(f).isEmpty()` that stops at the first match.** | depends on the list | The callback must have no effects. Until then: `!list.some(f)` |
| **`a // b` for `math.floor(a / b)`.** | looks only, a fifth of the time of this operation | Numbers only |

What JavaScript's rules cost, and will: lists that start at 0 (`list[i + 1]`), `map.size()` counts, `i < list.size()` is
asked again in each round (`const count = list.size()` first makes it a loop of Luau), and `filter`, `map` and `reduce`
after each other are loops of their own.
