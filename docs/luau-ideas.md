# Where hand-written Luau is still better

What could make the output faster or plainer, most worth first. The times are from 25 small game modules, written once in
TypeScript and once in Luau by hand, and run with Luau's own command line program. [`bench`](../bench/README.md) has them
and measures how much longer our output takes. Measure in Roblox before you take one of these: it has a place for that.

| | worth | what to mind |
| --- | --- | --- |
| **Types of other variables that hold a `Vector3`**, in native code: loop variables and locals that read `self` or a list of the module. Parameters have them. | as for parameters: up to 4 times faster for small vector functions, half the time for a loop over 100 projectiles | `local body: { position: Vector3 } = …` reads worse, and `self` can't have a type in `function Class:method()`. Check that Luau makes the same code, as for parameters |
| **The values of the fields in the table that `new` makes, also for a class with `extends`.** | making an object of a subclass takes up to twice as long as by hand | The constructor of the base class can be in another file or package, and can call a method of the subclass before its fields are set |
| **The constructor in `new`, also for a class that its file exports.** | one function less to read, and a fifth of the time where the constructor does more than to set fields | Only the whole program knows that nobody extends the class or passes it on, and a package never does. Changing that would compile every file again |
| **Types of parameters in a function with `0.5 * dt`.** Luau turns the operands around if it knows that `dt` is a number. | as above | Only a value with metamethods that TypeScript calls a number can tell, and the words of an error message. Until then: write `dt * 0.5` |
| **Small methods that Luau can inline**, such as `private keyOf(x, z)` for the cell of a grid. It looks a method up at each call, so it never does. | half the time of a loop over the cells of a grid | We had private methods that don't use `this` as functions, and took it out again. A spec replaces such a method by its name, a helper looks for it, and a class in Luau or behind another type has one of the same name. Each was silently ignored, and a package can't know who uses it. Until then: write the helper as a function outside the class, which Luau inlines |
| **Plain loops over a list that only its function has**, also where the callback calls something unknown: `const names = items.map(…); names.forEach((name) => show(name))`. | 10 to 40 % of an empty callback, and 4 lines. slither has 5 such loops in 255 files | We had it, and took it out again after four repairs. A list grows by more than `push`: `list["push"](…)`, a pattern, the variable of a loop. It gets out by more than its name: the last argument of a callback, and what `sort` returns |
| **Names of async functions in object literals and arguments.** | stack traces | The function has to move before the object |
| **A list of elements in an element without `_exp` in front of it.** `<frame>{items.map((item) => <Row … />)}</frame>` takes what stands before the list into locals, because the loop could change it. | looks only | `createElement` of React changes nothing, but the callback around it can |
| **`list.filter(f).isEmpty()` that stops at the first match.** | depends on the list | The callback must have no effects. Until then: `!list.some(f)` |
| **`a // b` for `math.floor(a / b)`.** | looks only, a fifth of the time of this operation | Numbers only |

What JavaScript's rules cost, and will: lists that start at 0 (`list[i + 1]`), `map.size()` counts, `i < list.size()` is
asked again in each round (`const count = list.size()` first makes it a loop of Luau), and `filter`, `map` and `reduce`
after each other are loops of their own.
