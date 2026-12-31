# Where rbxts-rs differs from roblox-ts

The output is compared with roblox-ts's `master` branch, which is newer than its last release. Everything else is the
same, letter for letter.

## Bugs that are fixed here

| | roblox-ts | rbxts-rs |
| --- | --- | --- |
| `continue` inside a `switch` | leaves the switch, and the rest of the loop still runs | continues the loop |
| `default` before other cases | the cases after it are lost | every case is there |
| A function called above its declaration, or declared after a `return` | is nil, or is never written | is written before the first statement that may call it |
| An import below code that uses it as the file loads | is nil there | is loaded before that code |
| `declare function f` below its use | a local hides the global | the global is used |
| `continue` in a `do … while` whose condition needs statements of its own (`++i < 5`) | skips them, so the loop may never end, or the script doesn't load | the condition is tested in full |
| A variable named like the loop's, in a block that continues a `for` loop | its value becomes the counter, so rounds are skipped | the counter keeps its value |
| `for (let f = () => f(); …)` | `f` is nil in the function | the function can call itself |
| `for` loop with a class in its body whose property starts with the counter (`value = i`) | instances made later get the last value | every round has its own value |
| A property initializer that uses a name which the constructor declares too | reads the constructor's parameter or local | reads the variable around the class |
| `[, b] = pair()` with a `LuaTuple` | writes a global named `_` | the unused value is a local |
| Conditional expression left of <code>\|\|</code> in a loop's bounds | <code>\|\|</code> only counts for its `else` side | the whole expression is in parentheses |
| `list?.join()` on a list of other values than strings | an error, because the values aren't converted | converted, as without `?.` |
| Tagged templates | a backslash is written unescaped, so the string changes | the exact text |
| Strings with a NUL or a carriage return | can be read differently by Luau | escaped |
| Names of temporary variables | can collide with names in your code | never |
| A function returned inside `try`, `catch` or `finally` | is lost, or reading it fails | returned |
| `return undefined as never` in a function that returns a `LuaTuple`, as an iterator ends | unpacks `nil`, which is an error | returns `nil`; a value that may be `undefined` is checked first |
| Typings of Luau code that return, or take from a callback, one value or several (`world.get(entity, A, B)` of jecs, `$tuple` in callbacks of charm, vide and sift) | an error on `master`; 3.0.0 compiles them | compiled as in 3.0.0. Functions written in TypeScript still have to choose one |
| `add: function (n: number) {}` in an object that another project or a package exports | declared as `add: (n: number) => void`, so it is called without its `self` | declared as the method `add(n: number): void` |
| `list[0]` of an `ArrayLike` | reads `list[0]`, which is always `nil` | reads the first item |
| `list["label"]` of an array with a field of its own (`number[] & { label: string }`) | adds 1 to the name, which is an error | reads the field |
| `value[0]` where `value` is an array or another object (<code>number[] \| { [n: number]: number }</code>) | reads the wrong item of the array | an error, because the two start at different keys |
| `list.push(f()!)`, where `f` ends without a `return` | an error, because `table.insert` gets no value | gets `nil` |
| `list.forEach(…)`, `map`, `filter` and the like with a callback that adds to `list` itself | visits the new values too, which may never end | visits the values that were there at the start, as in JavaScript |
| `import { count }` of an `export let` that its module changes later | a copy from when the module loaded | read from the module each time; a file that exports it again gets a warning, because that is a copy |
| `export let a = 1; export { a as b }` | only `b` is exported | both; an error if a function assigns to it |
| An import of an `export let`, exported again | is `nil` | exported |
| `export * from "./other"` next to an `export let` or `export { x } from` of the same name | the other module's replaces it | the file's own export stays |
| `//!native` after a licence or another comment | below `local TS`, where Luau ignores it | above the first code, like every directive that leads the file |
| A file past Luau's limits, such as 200 local variables in a function | builds, and then fails to load in Roblox | an error at the code; Luau's own compiler reads every file |
| `enum E { a = f(), b = a + 1 }` | reads a variable `a`, which is `nil` | reads `E.a` |
| `0 in list` | looks for the element before the first | the first element, as `list[0]` |
| `{ ...position }` of a Vector3, an Instance or another Roblox value | an error at run time | an error, as in `const { ...rest } = position` |
| `const { Body, ...rest } = response` of a table from `@rbxts/types` | an error | compiles |
| Variables, functions, classes and imports named `end`, `$value`, `größe`, `type` or `table`, which Luau reserves, can't have or needs for the output | an error; in `catch (error)` and some loops the wrong code or a crash | they have another name in the Luau (`_end`); exports, properties and class names keep it |
| `<_Component />` | a host element named `_Component` | the component, as TypeScript checks it |
| JSX entity that is no character (`&#x110000;`) | the compiler crashes | an error at its place |
| A Rojo project in a folder of the sources | the first build writes other import paths than the second, and a deleted one still counts | the same paths in every build |
| Rojo projects without a `name`, with comments or named `*.project.jsonc` | refused; a nested one without a name gives a wrong path | read as Rojo reads them |
| Packages behind a link (pnpm, Bun, workspaces) | Roblox's types aren't recognised, which changes the output | the same output as without links |
| Runtime library (`include`) | the one of the roblox-ts that runs; a `.lua` file of an older release stays beside it | always the one that this compiler's Luau needs, whichever roblox-ts is in `node_modules`; the older file goes |
| `rbxtsc -p` with a path that doesn't exist | builds the project in a folder above it | an error |
| `with { type: "json" }` after the import of a JSON file | an error | ignored, because it changes nothing |
| Error for a `@ts-ignore` comment | underlines everything after it too | underlines the comment |

## More of TypeScript

- `list.push(...values)` and `list.unshift(...values)`, also with other arguments before and after the spread, which
  roblox-ts refuses:

  ```lua
  table.move(values, 1, #values, #list + 1, list)
  ```

## Comments and directives

- The comments of class members are in the output, as those of statements are.
- `removeComments` keeps directives such as `//!native`.
- A directive that Luau would ignore gets a warning: a misspelled one, `// !native`, or one below the first code.

## Clearer errors

A build reports the errors of every file, type errors and roblox-ts's own together. roblox-ts stops at the first file
with an error of its own.

Errors about the project say which file and folder they are about, and what to change. This is what a missing runtime
folder looks like in roblox-ts and here:

```
Rojo project contained no data for include folder!
```

```
The Rojo project "…/default.project.json" is missing the folder "…/include", which holds the runtime library.
Suggestion: Add "include": { "$path": "include" } to ReplicatedStorage, or change the folder with --includePath.
```

TypeScript's errors about what Roblox doesn't have say what to write instead, and leave out its advice to change `lib`
or to install `@types/node`:

```
src/shop.ts(4,18): error TS2339: Property 'length' does not exist on type 'Item[]'.
  Suggestion: Write `items.size()`.
```

Errors in the tsconfig have a place and say what is wrong with it (`"outDir": 5`, a missing comma, no input files). As
with `tsc` they are reported alone, without the errors that follow from them.

Errors about unsupported syntax, such as `#name`, getters or regular expressions, say what to write instead.
`Symbol.iterator` (a missing global in the output), `await using` (a `const` that is never cleaned up), `using` (called
`var`) and `new.target` (a crash) are such errors too. Errors about a name say which name it is.

## Luau as a person would write it

- `count ?? 1` is `count or 1` where the type says that `count` can't be `false`. Where it can (`boolean`, `unknown`, a
  type parameter), it is `if flag == nil then true else flag`. roblox-ts uses a variable and an `if` statement for
  numbers, strings and booleans.
- `name || "none"`, with its check for `""`, is one `if` expression too.
- `if (count && name)` checks each operand: `if count ~= 0 and count == count and count and name ~= "" and name then`.
  roblox-ts makes a value of the whole expression first. `if (list.size())` is `if #list ~= 0 then`, and `!(a === b)` is
  `a ~= b`.
- `part?.Name` is `part and part.Name`, and `part?.Destroy()` is `if part then part:Destroy() end`. A receiver that is no
  variable gets one, named after what it holds: `local _humanoid = character and character.humanoid`. Where it can be
  `false`, it is compared with `nil`. roblox-ts nests `if` statements around one variable that holds each value in turn.
- Parentheses are written where Luau needs them, not wherever the TypeScript has them: `part:FindFirstChild("A"):Destroy()`.
  Those around a call that make one value of several stay.
- An enum with known values is one table: `setmetatable({ Red = 0 }, { __index = { [0] = "Red" } })`.
- `return;` in a function that returns nothing is `return`, and `"a" + (n + 1)` is `"a" .. n + 1`. A variable still gets
  its `tostring`, because it can be `nil`.
- `const ids = list.map(…)` builds `ids`, instead of `_newValue` with `local ids = _newValue` after it, unless something
  in between has that name.
- `{ name, ids: list.map(…) }` stays one table: the loop goes before it. Only where that could change the fields before
  it, the table is filled field by field, with `_object.ids = …` instead of `_object[_left] = …`.

## Less work at runtime

- `(...args) => f(...args)` is `f(...)`. A rest parameter that is only passed on needs no table, and `undefined` at the
  end arrives, as in JavaScript. With roblox-ts it is lost.
- A small function written as the callback of `map`, `filter`, `forEach`, `find`, `findIndex`, `some`, `every` or
  `mapFiltered`, and of `forEach` on a set or map, becomes the body of the loop. In a live game such a loop over a list
  takes 3 to 28 % less time, most for `filter`. Longer ones, which gain nothing, are called with the arguments that they
  take instead of always three. One that calls `error` with a level, `debug.info` or `debug.traceback` stays a function,
  because these count the functions around them.

  ```ts
  const lefts = list.map((item) => item.left);
  ```

  ```lua
  -- roblox-ts
  local _arg0 = function(item)
  	return item.left
  end
  local _newValue = table.create(#list)
  for _k, _v in list do
  	_newValue[_k] = _arg0(_v, _k - 1, list)
  end

  -- rbxts-rs
  local lefts = table.create(#list)
  for _k, item in list do
  	lefts[_k] = item.left
  end
  ```
- `[...list]` is `table.move(list, 1, #list, 1, {})`, and `[...list, item]` starts with a table of its full size:

  ```lua
  local _length = #list
  local _array = table.move(list, 1, _length, 1, table.create(_length + 1))
  _array[_length + 1] = item
  ```

  roblox-ts moves the values into an empty table that then grows. In Luau's own command line program, `[...list, item]`
  takes 20 to 50 % less time, and `[...list]` about as long. (`table.clone` would be faster, but it copies the
  list's metatable, its other fields and the space of a list that was cleared.)
- Comparisons that only ask whether there is something don't count: `map.size() > 0` is `next(map) ~= nil`, and
  `list.indexOf(value) !== -1` is `table.find(list, value) ~= nil`. `!(a === b)` is `a ~= b`, and `filter`, `find` and
  `findIndex` don't compare with `true` what a callback returns that only gives booleans (or nothing).
- Components that are read from an import, such as `React.Fragment` or `ThemeContext.Provider`, are not stored in a
  variable before their children, unless something could replace them meanwhile (`registry.Button`, an `export let`).
- `React.createElement` and functions like `math.max` are called directly. roblox-ts first stores them in a variable
  when a later argument could have a side effect, although nothing replaces them.
- Roblox's constructors and constants (`UDim2.fromScale`, `Vector2.zero`, `Enum` items) don't put JSX attributes in
  temporary variables, because they have no side effects.
- `new` gives an instance room for the fields that its constructors set, from three on. Otherwise its table grows with
  each of them. In the Luau program itself, not in a live game, making an instance takes about 40 % less time.

  ```lua
  -- class Animal { hp = 100; constructor(readonly name: string, private speed = 5) {} }
  function Animal.new(name, speed)
  	local self = setmetatable({
  		name = nil,
  		speed = nil,
  		hp = nil,
  	}, Animal)
  	self:constructor(name, speed)
  	return self
  end
  ```
- A `for` loop that Luau has no form of its own for is a plain `while` loop. A counter is only copied for each round if a
  function that can outlive the round uses it, which the callback of `filter` can't. In the Luau program itself, not in
  a live game, a round costs a fifth less, and 40 % less with such a function.

  ```lua
  -- roblox-ts
  local i = 0
  local _shouldIncrement = false
  while true do
  	if _shouldIncrement then
  		i += 1
  	else
  		_shouldIncrement = true
  	end
  	if not (i < #list) then
  		break
  	end
  	print(list[i + 1])
  end

  -- rbxts-rs
  local i = 0
  while i < #list do
  	print(list[i + 1])
  	i += 1
  end
  ```

## Plainer Luau

This runs as fast as roblox-ts's output, and is easier to read in a stack trace or a debugger.

- A `switch` whose clauses don't run into each other is an `if … elseif … else`. The others are still a
  `repeat … until true`. Neither copies the operand when the labels are the members of an enum.

  ```lua
  -- switch (kind) { case "a": one(); break; case "b": case "c": two(); break; default: three(); }
  if kind == "a" then
  	one()
  elseif kind == "b" or kind == "c" then
  	two()
  else
  	three()
  end
  ```
- `ready && start()` as a statement is `if ready then start() end`, and so are `||`, `??`, `?:` and `,`, also in
  `list.forEach((item) => ready && start(item))`, whose callback returns to nobody. roblox-ts stores each value in a
  local (`local _ = ready and start()`), of which a function can only have 200.
- `const f = () => …` is `local function f() … end`. The function has its name in stack traces and in the profiler, and
  one that calls itself needs no declaration before it.
- The `new` of a class has the parameters of its constructor instead of `...`, and `or self` only if the constructor
  returns a value. A class is one `local Class = setmetatable(…)`, without a block around it, unless something in it
  needs a local: `super`, or a static property.

## TypeScript 7

Type checking follows TypeScript 7 instead of TypeScript 5. [Upgrading](upgrading.md) lists what that changes.
