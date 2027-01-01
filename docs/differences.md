# Differences from roblox-ts

Every difference that we know between what your game does here and what it does with roblox-ts. roblox-ts means its `master`
branch, which is newer than its last release, 3.0.0. What is not listed here should do the same. If it does not, that is a bug:
[tell us](https://github.com/juztripper/agent-blox-compiler/issues).

Some of these bugs were fixed by rbxts-rs first. [The changelog](../CHANGELOG.md) says which ones this copy added.

| You are looking for | It is in |
| --- | --- |
| loops and `switch` | [bugs](#statements-and-functions), [lists that grow in a loop](#loops-over-lists-that-grow), [how `for` looks](#luau-for), [how `switch` looks](#luau-switch) |
| lists, maps, sets, strings, `LuaTuple` | [bugs](#values), [`push(...values)`](#more-of-typescript), [`map`, `filter` and the like](#faster-lists) |
| functions and names | [bugs with functions](#statements-and-functions), [bugs with names](#names-imports-and-exports), [how functions look](#luau-functions) |
| classes | [bugs](#statements-and-functions), [how classes look](#luau-classes), [`new`](#faster-new), [private methods](#faster-private) |
| promises, `async`, generators, `try` | [bugs](#generators-and-promises), [`return` in `try`](#statements-and-functions), [how `try` looks](#luau-try), [speed](#faster-promises) |
| `import` and `export` | [bugs](#names-imports-and-exports) |
| React and JSX | [bugs](#files-and-projects), [speed](#faster-react) |
| packages, pnpm, Rojo, `include` | [bugs](#files-and-projects), [packages with generators](#generators-and-promises), [workspaces](workspaces.md) |
| tsconfig, TypeScript 7 | [what TypeScript 7 changes](#typescript-7), [the switch, step by step](upgrading.md) |
| `//!native` and `@native` | [native code](#native-code) |
| error messages | [clearer errors](#clearer-errors) |

## Bugs that are fixed here

### Statements and functions

| | roblox-ts | here |
| --- | --- | --- |
| `continue` inside a `switch` | leaves the switch, and the rest of the loop still runs | continues the loop |
| `default` before other cases | the cases after it are lost | every case is there |
| A function called above its declaration, or declared after a `return` | is nil, or is never written | is written before the first statement that may call it |
| `declare function f` below its use | a local hides the global | the global is used |
| `continue` in a `do … while` whose condition needs statements of its own (`++i < 5`) | skips them, so the loop may never end, or the script doesn't load | the condition is tested in full |
| `do { … } while (!done())`, and then a line that starts with `(` | the script doesn't load, because Luau can't tell where the call ends | there is a `;` between them |
| A variable named like the loop's, in a block that continues a `for` loop | its value becomes the counter, so rounds are skipped | the counter keeps its value |
| `for (let f = () => f(); …)` | `f` is nil in the function | the function can call itself |
| `for` loop with a class in its body whose property starts with the counter (`value = i`) | instances made later get the last value | every round has its own value |
| A property initializer that uses a name which the constructor declares too | reads the constructor's parameter or local | reads the variable around the class |
| `if (big) super(10); else super(5);` in a class with properties of its own | the properties are set first, without those of the base class | they are set after `super(…)`, wherever it stands |
| `door.open = function () { return this.width; }`, where the type of `door` declares `open()` as a method | the function gets no `self`: `this` is that of the code around it, or `nil`; with parameters it is an error | the function gets the object as its `self` |
| `add: function (n: number) {}` in an object that another project or a package exports | declared as `add: (n: number) => void`, so it is called without its `self` | declared as the method `add(n: number): void` |
| A comment at the end of a constructor | is written twice | is written once |
| A function returned inside `try`, `catch` or `finally` | is lost, or reading it fails | is returned |
| `throw 5`, `throw e` in a `catch`, and errors that pass through `await`, `finally` or a generator | each time a script position is written before the text (`a:3: a:9: boom`), and a number becomes a text, so `e === 5` is false | the value arrives as it was. `throw "text"` still puts the position of the `throw` before the text |

### Values

| | roblox-ts | here |
| --- | --- | --- |
| `list[0]` of an `ArrayLike` | reads `list[0]`, which is always `nil` | reads the first item |
| `0 in list` | looks for the element before the first | looks for the first element, as `list[0]` |
| `list["label"]` of an array with a field of its own (`number[] & { label: string }`) | adds 1 to the name, which is an error | reads the field |
| `value[0]` where `value` is an array or another object (<code>number[] \| { [n: number]: number }</code>) | reads the wrong item of the array | an error, because the two start at different keys |
| `list.forEach(…)`, `map`, `filter` and the like, where the callback adds to `list`, in any way: itself, by calling something of another file, or while it waits | visits the new values too, which may never end | visits the values that were there at the start, as in JavaScript ([how](#loops-over-lists-that-grow)) |
| `list.push(f()!)`, where `f` ends without a `return` | an error, because `table.insert` gets no value | gets `nil` |
| `list?.join()` on a list of other values than strings | an error, because the values aren't converted | converts them, as without `?.` |
| `{ ...position }` of a Vector3, an Instance or another Roblox value | an error at run time | an error, as in `const { ...rest } = position` |
| `const { Body, ...rest } = response` of a table from `@rbxts/types` | an error | compiles |
| `enum E { a = f(), b = a + 1 }` | reads a variable `a`, which is `nil` | reads `E.a` |
| Conditional expression left of <code>\|\|</code> in a loop's bounds | <code>\|\|</code> only counts for its `else` side | the whole expression is in parentheses |
| Tagged templates | a backslash is written unescaped, so the string changes | the exact text |
| Strings with a NUL or a carriage return | can be read differently by Luau | escaped |
| `[, b] = pair()` with a `LuaTuple` | writes a global named `_` | the unused value is a local |
| `return undefined as never` in a function that returns a `LuaTuple`, as an iterator ends | unpacks `nil`, which is an error | returns `nil`; a value that may be `undefined` is checked first |
| Typings of Luau code that return, or take from a callback, one value or several (`world.get(entity, A, B)` of jecs, `$tuple` in callbacks of charm, vide and sift) | an error on `master`; 3.0.0 compiles them | compiled as in 3.0.0. Functions written in TypeScript still have to choose one |

### Names, imports and exports

| | roblox-ts | here |
| --- | --- | --- |
| Variables, functions, classes and imports named `end`, `$value`, `größe`, `type`, `table` or `exports`, which Luau reserves, can't have or needs for the output | an error; in `catch (error)` and some loops the wrong code or a crash | they have another name in the Luau (`_end`). Exports, properties and class names keep it |
| Names of temporary variables | can collide with names in your code | never do |
| An import below code that uses it | is `nil` while the file loads | is loaded before that code |
| `import { count }` of an `export let` that its module changes later | a copy from when the module loaded | is read from the module each time. A file that exports it again gets a warning, because that is a copy |
| `export let a = 1; export { a as b }` | only `b` is exported | both are; an error if a function assigns to it |
| `export let [a, b] = [1, 2]` and `= pair()` | exports nothing, and changing `a` in a function is an error | exports both |
| An import of an `export let`, exported again | is `nil` | is exported |
| `export * from "./other"` next to an `export let` or `export { x } from` of the same name | the other module's replaces it | the file's own export stays |
| `import("./b")` in a function of `a`, where `b` imports `a` | "circular dependency", and later imports of `a` fail too | works, because `a` has loaded |

### Generators and promises

| | roblox-ts | here |
| --- | --- | --- |
| Parameters of a generator with a default, a pattern or `...rest` | are read at the first `next()` instead of the call, and `...rest` makes the file fail to load | are read at the call |
| `yield*` over a list, set, map, string or iterable function | calls a `next` that they don't have | yields each value; over a union of such types, an error, and so is using what `yield*` itself gives for a list |
| A generator that waits (`task.wait`, `InvokeServer`, a promise's `expect`) | each wait counts as a `yield` of `undefined`, and the real value is lost | `next()` waits too. Generators use `TS.makeGenerator`, and loops over them call `next` themselves, because Luau doesn't let the iterator of `for … in` wait |
| `break` or `return` in a loop over a generator | the generator stays where it is, and its `finally` never runs | the generator is closed, as in JavaScript: its `finally` runs, and it has no more values. Not when an error leaves the loop, when the loop is in a generator that is closed itself, or for `const [first] = generator()` |
| `next()` without a value, after which the generator uses the `yield` (`tostring(yield 1)`) | the `yield` gives nothing at all, which can be an error | the `yield` is `undefined` |
| Several `Promise.delay(1)` that end at the same time | the last one ends first | they end in the order in which they began |
| `finally` in an async function that is cancelled | never runs | runs, in a thread of its own |
| An error in a promise's `finally` handler | goes to whoever settled the promise, and other handlers and `await`s don't run | rejects the promise that `finally` returned |
| A promise that is cancelled from its own code, or has an `onCancel` hook that throws | an error, and `finally` handlers and other promises don't hear of it | is cancelled as from anywhere else |
| `Promise.all`, `some`, `any` or `race` over cancelled promises | never settles | rejects with the kind `AlreadyCancelled`, `race` only when all are cancelled |
| `Promise.defer`, cancelled | runs anyway | doesn't run, or stops |
| `Promise.retry` with a callback that throws | doesn't retry | retries |

A package that has generators and is built here needs this runtime library, so it doesn't work in a project that is
built with roblox-ts. Packages built with roblox-ts work here.

### Files and projects

| | roblox-ts | here |
| --- | --- | --- |
| A file past Luau's limits, such as 200 local variables in a function | builds, and then fails to load in Roblox | an error at the code. Luau's own compiler reads every file |
| Expressions that leave locals behind (`get()?.a?.b`, `list.map(…)`) in a function that comes close to 200 | the file fails to load | they get a `do … end` with the statement that they are for |
| `//!native` after a licence or another comment | stands below `local TS`, where Luau ignores it | stands above the first code, like every directive that leads the file |
| `<_Component />` | a host element named `_Component` | the component, as TypeScript checks it |
| JSX entity that is no character (`&#x110000;`) | the compiler crashes | an error at its place |
| Error for a `@ts-ignore` comment | underlines everything after it too | underlines the comment |
| `with { type: "json" }` after the import of a JSON file | an error | is ignored, because it changes nothing |
| A Rojo project in a folder of the sources | the first build writes other import paths than the second, and a deleted one still counts | the same paths in every build |
| Rojo projects without a `name`, with comments or named `*.project.jsonc` | refused; a nested one without a name gives a wrong path | read as Rojo reads them |
| Packages behind a link (pnpm, Bun, workspaces) | Roblox's types aren't recognised, which changes the output | the same output as without links |
| Runtime library (`include`) | the one of the roblox-ts that runs; a `.lua` file of an older release stays beside it | always the one that this compiler's Luau needs, whichever roblox-ts is in `node_modules`; the older file goes |
| `rbxtsc -p` with a path that doesn't exist | builds the project in a folder above it | an error |

### Loops over lists that grow

What a callback calls can do anything, so the loop then leaves out what stands behind the last value of its start:

```lua
local _listeners = self.listeners
local _last = table.maxn(_listeners)
for _k, listener in _listeners do
	if _k > _last then
		continue
	end
	listener(event)
end
```

This takes 10 to 30 % of the time of a call that does nothing (Luau alone), so nothing beside one that does something. A
loop is plain where it is certain that the list stays as long as it is: the callback only calls functions of the same file
whose calls are known too, Luau's libraries, and methods such as `FindFirstChild`, or nothing else has the list
(`players.GetPlayers().forEach(…)`, `const names = list.map(…)`). A list with gaps is visited in full, in no order, as
with roblox-ts. `reduce` takes the length at the start, as there, and gets `nil` for an item that its callback removed.

## More of TypeScript

`list.push(...values)` and `list.unshift(...values)` work, also with other arguments before and after the spread:

```lua
table.move(values, 1, #values, #list + 1, list)
```

## Native code

`/** @native */` above a function, a method or a constructor, or directly before an arrow function, is Luau's `@native`: Roblox
compiles this one function to machine code. roblox-ts keeps it as a comment, so the same sources build with both.

```ts
/**
 * Moves every projectile by one step.
 * @native
 */
export function step(projectiles: Projectile[], dt: number) {
```

The tag has to start its line, and it is for this function alone: functions in it need a tag of their own, except for what
the compiler makes of a `try` or a generator. Above anything else, such as a class, it is an error that says where it belongs.
A callback with the tag stays a function and is not written into the loop of its `map` or `filter`.

In native code, `//!native` or `@native`, the parameters of a function have types if one of them is or holds a `Vector3`.
Without them Luau's native code takes the operands for numbers, as
[Roblox's page](https://create.roblox.com/docs/luau/native-code-gen) says. Luau alone: functions that calculate with vectors
take a quarter to 85 % of the time, moving 100 projectiles half. Outside native code types change nothing.

```lua
@native
local function step(projectiles: { { position: Vector3, velocity: Vector3, drag: number } }, dt: number)
```

- Only `Vector3`, `number`, and lists, maps and objects of these, with the fields that the function names. Other types gain
  nothing or make the code slower, and a function without vectors gains nothing either.
- They are hints. Whatever a value really is, also after a cast, the function does the same as without them: native code checks
  each value, and a build keeps the types only where Luau's compiler makes the same instructions with and without them. It
  does not for `0.5 * dt`, which it turns around for a number. Write `dt * 0.5`, and the function keeps its types.
- Other variables, the fields of `self` and what functions return have no types. In a hot loop it helps to give `this.bodies`
  to a function of the module as an argument.

## Clearer errors

A build reports the errors of every file. roblox-ts stops at the first file with an error of its own. In one file, type errors
come first, and roblox-ts's own errors when those are gone. `--json` writes them [for programs](json.md), and `rbxtsc check` reports them and writes no
files.

Errors about unsupported syntax, such as `#name`, getters or regular expressions, say what to write instead. So do code
that roblox-ts compiles to something else, such as `Symbol.iterator` (a global that doesn't exist) and `await using`
(never cleaned up), code that crashes it (`new.target`), and files that Luau can't load. TypeScript's errors about what
Roblox doesn't have do too, without its advice to change `lib` or to install `@types/node`:

```
src/shop.ts(5,22): error TS2339: Property 'length' does not exist on type 'Item[]'.
  Suggestion: Write `items.size()`.
```

Errors about the project say which file and folder they are about, and what to change. This is what a missing runtime
folder looks like in roblox-ts and here:

```
Rojo project contained no data for include folder!
```

```
The Rojo project "…/default.project.json" is missing the folder "…/include", which holds the runtime library.
Suggestion: Add "include": { "$path": "include" } to ReplicatedStorage, or change the folder with --includePath.
```

Errors in the tsconfig have a place and say what is wrong with it (`"outDir": 5`, a missing comma, no input files). As
with `tsc` they are reported alone, without the errors that follow from them.

When the game runs, an unhandled error in an `async` function comes with the stack trace of the place that threw it and
of each `await` that it went through, and a table shows its fields. roblox-ts prints the text, or the address of the
table, and where the promise was made. The runtime library also says which module failed to load and which script
imported it, which promise was cancelled while something awaited it, and that a package was built by another version of
the compiler, if it asks for something that isn't there.

## Plainer Luau

This is about as fast as roblox-ts's output, and easier to read, also in a stack trace or a debugger.

- **Conditions.** `if (count && name)` checks each operand:
  `if count ~= 0 and count == count and count and name ~= "" and name then`. roblox-ts makes a value of the whole
  expression first. `if (list.size())` is `if #list ~= 0 then`, and `!(a === b)` is `a ~= b`.
- **`??` and `||`.** `count ?? 1` is `count or 1` where the type says that `count` can't be `false`. Where it can
  (`boolean`, `unknown`, a type parameter), it is `if flag == nil then true else flag`, and `flag or false` for
  `flag ?? false`. `name || "none"`, with its check for `""`, is one `if` expression too. roblox-ts uses a variable and an `if` statement.
- **`?.`** `part?.Name` is `part and part.Name`, and `part?.Destroy()` is `if part then part:Destroy() end`. A receiver
  that is no variable gets one, named after what it holds: `local _humanoid = character and character.humanoid`. Where
  it can be `false`, it is compared with `nil`. roblox-ts nests `if` statements around one variable that holds each
  value in turn.
- **Values that nobody takes.** `ready && start()` as a statement is `if ready then start() end`, and so are `||`, `??`,
  `?:` and `,`, also in `list.forEach((item) => ready && start(item))`, whose callback returns to nobody. roblox-ts
  stores each value in a local (`local _ = ready and start()`), of which a function can only have 200.
  `onClick={() => void buy()}` has no `return nil`, because its type says that nobody takes a value.
- **Variables.** `const ids = list.map(…)` builds `ids`, instead of `_newValue` with `local ids = _newValue` after it,
  unless something in between has that name. `{ name, ids: list.map(…) }` stays one table: the loop goes before it. Only
  where that could change the fields before it, the table is filled field by field.
- **Patterns.** What a pattern takes apart is called after its type, and what is read one after the other shares a line.
  `function add({ id, count }: Item)` is

  ```lua
  local function add(_item)
  	local id, count = _item.id, _item.count
  ```

  instead of `_param` with a line for each name. It stays `_param` where the type has no name. Names that
  don't fit on a line of about 100 characters have a line each.
- <a name="luau-functions"></a>**Functions.** `const f = () => …` is `local function f() … end`. The function has its name in stack traces and in the
  profiler, and one that calls itself needs no declaration before it. One that is assigned has a name too:
  `function self.onHit(part)` is `self.onHit = function(part)` in Luau. `return;` in a function that returns nothing is
  `return`.

  An `async` function is declared first, `local function load(id) … end`, and then `local load = TS.async(load)`, so that
  it has its name too. Those in an object literal (`{ async load() {} }`) or an argument have none, and in a function or
  file with more than about 90 of them they stay in the call, because each takes one more of Luau's 200 locals.
- <a name="luau-classes"></a>**Classes.** `new` has the parameters of the constructor instead of `...`, and `or self` only if the constructor
  returns a value. A constructor that nothing else can call, because the class is only used to make instances in its own
  file, is a part of `new`:

  ```lua
  function Timer.new(seconds)
  	local self = setmetatable({}, Timer)
  	self.seconds = seconds
  	self:start()
  	return self
  end
  ```

  `super.move()` is `Animal.move(self)`, where roblox-ts has a `local super = Animal`. That is still there where `Animal`
  means something else in the class, can change (`let`) or is read from a module (`animals.Animal`). A class is one
  `local Class = setmetatable(…)`, without a block around it, unless something in it needs a local. The comments of its
  members are in the output, as those of statements are.
- **Comments above types.** `interface` and `type` are not in the output, and neither is what stands above them, except
  for a comment at the top of the file or one that a blank line sets apart. roblox-ts leaves it above the code after it.
- **Enums.** One with known values is one table: `setmetatable({ Red = 0 }, { __index = { [0] = "Red" } })`.
- **Parentheses** are where Luau needs them, not wherever the TypeScript has them: `part:FindFirstChild("A"):Destroy()`.
  Those around a call that make one value of several stay.
- **`"a" + (n + 1)`** is `"a" .. n + 1`. A variable still gets its `tostring`, because it can be `nil`.
- <a name="luau-switch"></a>**`switch`.** One whose clauses don't run into each other is an `if … elseif … else`. The others are still a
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
- <a name="luau-for"></a>**`for`.** A loop that counts to a bound which stays the same is a loop of Luau: `for (let i = 0; i < count; i++)` is
  `for i = 0, count - 1 do`, with `math.ceil(count)` where `count` may not be whole, and
  `for (let i = list.size() - 1; i >= 0; i--)` is `for i = #list - 1, 0, -1 do`. roblox-ts does that for constants only.
  The others, such as `i < list.size()`, which the body could change, are plain `while` loops. A counter is only copied
  for each round if a function that can outlive the round uses it, which the callback of `filter` can't.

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

  -- here
  local i = 0
  while i < #list do
  	print(list[i + 1])
  	i += 1
  end
  ```
- <a name="luau-try"></a>**`try`** with only a `catch` is a `pcall` and an `if`:

  ```lua
  -- roblox-ts
  local _exitType, _returns = TS.try(function()
  	return TS.TRY_RETURN, table.pack(load(key))
  end, function(e)
  	warn(e)
  end)
  if _exitType then
  	return unpack(_returns, 1, _returns.n)
  end

  -- here, for: try { return load(key); } catch (e) { warn(e); }
  local _success, _result = pcall(function()
  	return load(key)
  end)
  if not _success then
  	local e = _result
  	warn(e)
  else
  	return _result
  end
  ```
- **The first line** says where the file comes from, `-- Compiled from src/shop/shop-screen.tsx`, as seen from the tsconfig,
  instead of roblox-ts's version.
- **Directives.** `removeComments` keeps comments such as `//!native`. One that Luau would ignore gets a warning: a
  misspelled one, `// !native`, or one below the first code.

## Less work at runtime

All times are from Luau's own command line program, "Luau alone". In Roblox they can be others, and nobody has measured there yet.

- <a name="faster-lists"></a>A small function written as the callback of `map`, `filter`, `forEach`, `find`, `findIndex`, `some`, `every`,
  `mapFiltered` or `reduce`, and of `forEach` on a set or map, becomes the body of the loop. Such a loop over a list takes
  3 to 28 % less time, most for `filter`, and that of `reduce` 20 to 40 % less (Luau alone). So does one that is nothing
  but a value, however long, such as a JSX element. A `return` before the end becomes a `continue`, unless it is in a loop
  of the callback. Other long ones, which gain nothing, are called with the arguments that they take instead of
  always three. One that calls `error` with a level, `debug.info` or `debug.traceback` stays a function, because these
  count the functions around them.

  ```lua
  -- const lefts = list.map((item) => item.left);
  -- roblox-ts
  local _arg0 = function(item)
  	return item.left
  end
  local _newValue = table.create(#list)
  for _k, _v in list do
  	_newValue[_k] = _arg0(_v, _k - 1, list)
  end
  local lefts = _newValue

  -- here
  local lefts = table.create(#list)
  for _k, item in list do
  	lefts[_k] = item.left
  end

  -- buffs.filter((buff) => { if (buff.endsAt > now) return true; print(buff.name, "ended"); return false; })
  for _, buff in buffs do
  	if buff.endsAt > now then
  		_length += 1
  		_newValue[_length] = buff
  		continue
  	end
  	print(buff.name, "ended")
  end
  ```
- `new Map(list.map((item) => [item.id, item]))` and `new Set(list.map(…))` are filled in that loop. Without a list of
  pairs between them this takes a third to half of the time (Luau alone).
- `list.filter(f).size()` and `isEmpty()` count without making a list, in 25 to 65 % of the time (Luau alone).
- `[...list]` is `table.move(list, 1, #list, 1, {})`, and `[...list, item]` starts with a table of its full size:

  ```lua
  local _length = #list
  local _array = table.move(list, 1, _length, 1, table.create(_length + 1))
  _array[_length + 1] = item
  ```

  roblox-ts moves the values into an empty table that then grows. Luau alone: `[...list, item]` takes 20 to 50 % less
  time, and `[...list]` about as long. (`table.clone` would be faster, but it copies the list's metatable, its other
  fields and the space of a list that was cleared.)
- `(...args) => f(...args)` is `f(...)`. A rest parameter that is only passed on needs no table, which takes a fifth of
  the time (Luau alone), and `undefined` at the end arrives, as in JavaScript. With roblox-ts it is lost. That goes for
  a callback in its loop too: `listeners.forEach((listener) => listener(...args))` calls `listener(...)`,
  which takes half to 90 % of the time.
- <a name="faster-new"></a>A constructor that only sets fields gives their values to the table that `new` makes, instead of being called for them.
  Luau alone: making an instance takes 20 to 60 % less time, as little as in Luau written by hand. The constructor is still
  there if a subclass or another file could call it.

  ```lua
  -- class Animal { hp = 100; constructor(readonly name: string, private speed = 5) {} }
  function Animal.new(name, speed)
  	if speed == nil then
  		speed = 5
  	end
  	return setmetatable({
  		name = name,
  		speed = speed,
  		hp = 100,
  	}, Animal)
  end
  ```

  That is for classes without `extends` and decorators, whose fields don't read each other (`area = this.width * 2`) and hold
  no function, and where nothing else happens. The instance of any other class starts with room for the fields that its constructors set, from three on:
  `local self = setmetatable({ name = nil, speed = nil, hp = nil }, Animal)`. Otherwise its table grows with each of them,
  and making it takes about 1.7 times as long.
- <a name="faster-private"></a>A `private` method that doesn't use `this` is a `local function` in front of the class's methods. Luau inlines small
  ones, which it never does with a method. Luau alone: looking up the cells of a grid takes 15 to 60 % less time.

  ```lua
  -- class Grid { private keyOf(x: number, z: number) { return z * 1000 + x; } get(x: number, z: number) { … } }
  local function keyOf(x, z)
  	return z * 1000 + x
  end
  function Grid:get(x, z)
  	return self.cells[keyOf(x, z)]
  end
  ```

  It is then not on the object. It stays a method if anything but `this.keyOf(…)` uses it: a file that reads
  `grid["keyOf"]` or gives the grid a type with that name (`grid as unknown as { keyOf: () => number }`), as a spec does to
  replace it, a constant with the text `"keyOf"`, a class that gives itself another type
  (`this as unknown as Record<string, Callback>`), or one with a `keyOf` of its own that extends a variable or an assertion
  (`extends (Grid as unknown as …)`). So do `async` methods, generators, methods that call each other or that
  call `error` with a level, and those of classes with decorators, such as Flamework's. What isn't seen is another file that
  puts the name together at run time.
- A counting loop of Luau takes 10 to 25 % less time than the `while` loop. Luau alone.
- A round of the `while` loop above costs a fifth less, and 40 % less when a function uses the counter. Luau alone.
- `try` with only a `catch` takes a third to 60 % of the time when nothing throws, and a returned value is no longer
  packed into a table. Luau alone.
- <a name="faster-promises"></a>A call of an `async` function takes half the time, an `await` that waits a fifth, and `Promise.delay` no longer gets
  slower with the number of delays. A settled promise of an `async` function holds 0.6 KB instead of 2.5 KB. Luau alone.
- `Promise.resolve` makes its promise without a thread, in a sixth of the time. `Promise.all`, `some` and `allSettled`
  read promises that have resolved already instead of chaining to them: 0.1 to 0.4 of the time from ten on, and about half
  for fewer. Luau alone.
- Comparisons that only ask whether there is something don't count: `map.size() > 0` is `next(map) ~= nil`, and
  `list.indexOf(value) !== -1` is `table.find(list, value) ~= nil`. `filter`, `find` and `findIndex` don't compare with
  `true` what a callback returns that only gives booleans (or nothing).
- <a name="faster-react"></a>`React.createElement` and functions like `math.max` are called directly. roblox-ts first stores them in a variable
  when a later argument could have a side effect, although nothing replaces them. Components that are read from an
  import, such as `React.Fragment` or `ThemeContext.Provider`, are not stored before their children either, unless
  something could replace them meanwhile (`registry.Button`, an `export let`).
- Roblox's constructors and constants (`UDim2.fromScale`, `Vector2.zero`, `Enum` items) don't put JSX attributes in
  temporary variables, because they have no side effects.

Two things cost more, because they remember what to clean up. Luau alone: a `try` with a `finally` and without a
`return` takes 0.27 instead of 0.18 µs, and making a generator 0.74 instead of 0.45 µs.

## TypeScript 7

Types are checked as TypeScript 7 does it, not 5. [The switch](upgrading.md) says what to change in your tsconfig, and what to do
about the usual new errors. What else is different:

- **Some errors are new,** because TypeScript 7 finds more mistakes in types. [The usual ones](upgrading.md#4-if-it-reports-errors).
- **The words of an error can be others,** and the order of types in it (`"a" | "b" | "c"`). Its code, such as TS2769, stays.
- **A project on a network path** (`\\server\share`) is not read: `TS5083: Cannot read file`. Use a folder of your computer, or
  give the path a drive letter.
- **For packages:** the `.d.ts` files are the same, and the `.d.ts.map` files differ in some places.
- **For plugins:** the properties of a type come in TypeScript 7's order.

[For people who work on the compiler](tsrs.md#typescript-5-behaviour-that-is-not-reproduced) there is the whole story, with a rare
case about `yield`.
