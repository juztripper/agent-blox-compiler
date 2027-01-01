# Where hand-written Luau is still better

What could make the output faster or plainer, most worth first. The times are from 25 small game modules, written once in
TypeScript and once in Luau by hand, and run with Luau's own command line program. [`bench`](../bench/README.md) has them
and measures how much longer our output takes. Measure in Roblox before you take one of these: it has a place for that.

| | worth | what to mind |
| --- | --- | --- |
| **Types of parameters that hold a `Vector3`, in files with `//!native`.** Without them Luau's native code expects numbers. | up to 2 times faster for vector arithmetic in native code, nothing elsewhere | Only `Vector3`, `number`, `boolean`, `string`, `buffer` and tables of these: a type that Luau misreads makes code slower |
| **The values of the fields in the table that `new` makes, also for a class with `extends`.** | making an object of a subclass takes up to twice as long as by hand | The constructor of the base class can be in another file or package, and can call a method of the subclass before its fields are set |
| **The constructor in `new`, also for a class that its file exports.** | one function less to read, and a fifth of the time where the constructor does more than to set fields | Only the whole program knows that nobody extends the class or passes it on, and a package never does. Changing that would compile every file again |
| **Names of async functions in stack traces**: `local function load() … end`, then `load = TS.async(load)`. | stack traces | One more line for each, and the local is no constant any more |
| **`_item` for `{ id }: Item`** instead of `_param`, and `local id, count = _item.id, _item.count` on one line. | looks only | A type without a name |
| **The name of the source file in the first line** instead of the version of roblox-ts. | looks only | Tools that compare with roblox-ts skip the line |
| **`list.filter(f).isEmpty()` that stops at the first match.** | depends on the list | The callback must have no effects. Until then: `!list.some(f)` |
| **`a // b` for `math.floor(a / b)`.** | looks only, a fifth of the time of this operation | Numbers only |

What JavaScript's rules cost, and will: lists that start at 0 (`list[i + 1]`), `map.size()` counts, `i < list.size()` is
asked again in each round (`const count = list.size()` first makes it a loop of Luau), and `filter`, `map` and `reduce`
after each other are loops of their own.
