# Where hand-written Luau is still better

What could make the output faster or plainer, most worth first. The times are from 25 small game modules, written once in
TypeScript and once in Luau by hand, and run with Luau's own command line program. Over all of them our output takes 7 %
longer than the Luau written by hand, and 9 % in native code; that of roblox-ts 14 and 13 %. Measure in Roblox before you
take one of these.

| | worth | what to mind |
| --- | --- | --- |
| **A private method without `this` as a `local function`.** Luau never inlines a method. | 1.7 to 2 times faster where a small one runs in a hot loop, such as the key of a grid cell | It counts towards the 200 locals, has to stand above its callers, and is gone from the object. Until then: write such a helper as a function of the module |
| **Types of other variables that hold a `Vector3`**, in native code: loop variables and locals that read `self` or a list of the module. Parameters have them. | as for parameters: up to 4 times faster for small vector functions, half the time for a loop over 100 projectiles | `local body: { position: Vector3 } = …` reads worse, and `self` can't have a type in `function Class:method()`. Check that Luau makes the same code, as for parameters |
| **Types of parameters in a function with `0.5 * dt`.** Luau turns the operands around if it knows that `dt` is a number. | as above | Only a value with metamethods that TypeScript calls a number can tell, and the words of an error message. Until then: write `dt * 0.5` |
| **Names of async functions in object literals and arguments.** | stack traces | The function has to move before the object |
| **The values of the fields in the table that `new` makes**, instead of `nil` and a call of the constructor. | making an object takes 1.5 to 2.9 times as long as by hand | Only for classes without `extends` whose constructor just sets fields. `Class.constructor` has to stay for subclasses in other files |
| **`Promise.all` that reads settled promises at once**, and `Promise.resolve` without an executor. | 5 to 10 times faster when hundreds of promises have settled already. Nothing beside a real request | Cancelling and unhandled errors |
| **`list.filter(f).size()` that only counts.** | 2 to 3 times faster, and no list | The callback can have effects, so `isEmpty()` can't stop early |
| **`...` for rest arguments that a callback in a loop passes on**, as in an event bus. | 8 % less time and no table | Known only after the callback is written into its loop |
| **Callbacks with an early `return`**, or with one long expression such as a JSX element, in their loop. | 0 to 30 % of the loop | `continue` for the `return`, but not in a loop of the callback; the 200 locals |
| **`a // b` for `math.floor(a / b)`.** | looks only, a fifth of the time of this operation | Numbers only |

What JavaScript's rules cost, and will: lists that start at 0 (`list[i + 1]`), `map.size()` counts, `i < list.size()` is
asked again in each round (`const count = list.size()` first makes it a loop of Luau), and `filter`, `map` and `reduce`
after each other are loops of their own.
