# Where rbxts-rs differs from roblox-ts

The output is compared with roblox-ts's `master` branch, which is newer than its last release. Everything else is the
same, letter for letter.

## Bugs that are fixed here

| | roblox-ts | rbxts-rs |
| --- | --- | --- |
| `continue` inside a `switch` | leaves the switch, and the rest of the loop still runs | continues the loop |
| `default` before other cases | the cases after it are lost | every case is there |
| A function called above its declaration, or declared after a `return` | is nil, or is never written | is written before the first statement that may call it |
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
| `catch (error)`, `catch (end)` | `throw` in it calls the caught value, or the compiler crashes | the variable gets another name (`_error`) |
| Loop variables such as `table` or `type`, where roblox-ts allows them (`for (const [type, n] of map)`) | can break methods such as `push` in the loop | the variable gets another name (`_table`) |
| Loop variables that Luau can't have, such as `$i` | can crash the compiler | an error at the name |
| `<_Component />` | a host element named `_Component` | the component, as TypeScript checks it |
| JSX entity that is no character (`&#x110000;`) | the compiler crashes | an error at its place |
| A Rojo project in a folder of the sources | the first build writes other import paths than the second, and a deleted one still counts | the same paths in every build |
| Packages behind a link (pnpm, Bun, workspaces) | Roblox's types aren't recognised, which changes the output | the same output as without links |
| Error for a `@ts-ignore` comment | underlines everything after it too | underlines the comment |

## Clearer errors

Errors about the project say which file and folder they are about, and what to change. This is what a missing runtime
folder looks like in roblox-ts and here:

```
Rojo project contained no data for include folder!
```

```
The Rojo project "…/default.project.json" is missing the folder "…/include", which holds the runtime library.
Suggestion: Add "include": { "$path": "include" } to ReplicatedStorage, or change the folder with --includePath.
```

Errors about unsupported syntax, such as `#name`, getters or regular expressions, say what to write instead. Errors about
a name say which name it is.

## Less work at runtime

- A small function written as the callback of `map`, `filter`, `forEach`, `find`, `findIndex`, `some`, `every` or
  `mapFiltered`, and of `forEach` on a set or map, becomes the body of the loop. In a live game such a loop over a list
  takes 3 to 28 % less time, most for `filter`. Longer ones, which gain nothing, are called with the arguments that they
  take instead of always three.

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
  local _newValue = table.create(#list)
  for _k, item in list do
  	_newValue[_k] = item.left
  end
  ```
- `[...list]`, `[...list, item]` and `[...list, ...others]` start with `table.clone(list)`. roblox-ts moves the values
  into an empty table that grows. In a live game a copy takes 25 to 50 % less time, and one with an item added 60 to
  73 %.
- Components that are read from an import, such as `React.Fragment` or `ThemeContext.Provider`, are not stored in a
  variable before their children.
- `React.createElement` and functions like `math.max` are called directly. roblox-ts first stores them in a variable
  when a later argument could have a side effect, although nothing replaces them.
- Roblox's constructors and constants (`UDim2.fromScale`, `Vector2.zero`, `Enum` items) don't put JSX attributes in
  temporary variables, because they have no side effects.

- `new` gives an instance room for the fields that its constructors set, from three on. Otherwise its table grows with
  each of them. In the Luau program itself, not in a live game, making an instance takes 40 to 45 % less time.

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
  closure uses it. In the Luau program itself, not in a live game, a round costs a fifth less, and 40 % less with a
  closure.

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
- `ready && start()` as a statement is `if ready then start() end`, and so are `||`, `??`, `?:` and `,`. roblox-ts
  stores each value in a local (`local _ = ready and start()`), of which a function can only have 200.
- `const f = () => …` is `local function f() … end`. The function has its name in stack traces and in the profiler, and
  one that calls itself needs no declaration before it.
- The `new` of a class has the parameters of its constructor instead of `...`, and `or self` only if the constructor
  returns a value. A class is one `local Class = setmetatable(…)`, without a block around it, unless something in it
  needs a local: `super`, or a static property.

## TypeScript 7

Type checking follows TypeScript 7 instead of TypeScript 5. [Upgrading](upgrading.md) lists what that changes.
