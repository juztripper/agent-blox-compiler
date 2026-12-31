# Where rbxts-rs differs from roblox-ts

The output is compared with roblox-ts's `master` branch, which is newer than its last release. Everything else is the
same, letter for letter.

## Bugs that are fixed here

| | roblox-ts | rbxts-rs |
| --- | --- | --- |
| `continue` inside a `switch` | leaves the switch, and the rest of the loop still runs | continues the loop |
| `default` before other cases | the cases after it are lost | every case is there |
| `[, b] = pair()` with a `LuaTuple` | writes a global named `_` | the unused value is a local |
| Conditional expression left of <code>\|\|</code> in a loop's bounds | <code>\|\|</code> only counts for its `else` side | the whole expression is in parentheses |
| `list?.join()` on a list of other values than strings | an error, because the values aren't converted | converted, as without `?.` |
| Tagged templates | a backslash is written unescaped, so the string changes | the exact text |
| Strings with a NUL or a carriage return | can be read differently by Luau | escaped |
| Names of temporary variables | can collide with names in your code | never |
| A function returned inside `try`, `catch` or `finally` | is lost, or reading it fails | returned |
| `return undefined as never` in a function that returns a `LuaTuple`, as an iterator ends | unpacks `nil`, which is an error | returns `nil`; a value that may be `undefined` is checked first |
| `catch (error)`, `catch (end)` | `throw` in it calls the caught value, or the compiler crashes | the variable gets another name (`_error`) |
| Parameters of a generator with a default, a pattern or `...rest` | are read at the first `next()` instead of the call, and `...rest` makes the file fail to load | read at the call |
| `yield*` over a list, set, map, string or iterable function | calls a `next` that they don't have | yields each value; over a union of such types, an error |
| A generator that waits (`task.wait`, `InvokeServer`, a promise's `expect`) | each wait counts as a `yield` of `undefined`, and the real value is lost | `next()` waits too. Generators use `TS.makeGenerator`, and loops over them call `next` themselves, because Luau doesn't let the iterator of `for … in` wait |
| `import("./b")` in a function of `a`, where `b` imports `a` | "circular dependency", and later imports of `a` fail too | works, because `a` has loaded |
| `Promise`: an error in a `finally` handler | goes to whoever settled the promise, and other handlers and `await`s don't run | rejects the promise that `finally` returned |
| `Promise`: cancelling it from its own code, or with an `onCancel` hook that throws | an error, and `finally` handlers and other promises don't hear of it | cancelled as from anywhere else |
| `Promise.all`, `some`, `any` or `race` over cancelled promises | never settles | rejects with the kind `AlreadyCancelled`, `race` only when all are cancelled |
| `Promise.defer`, cancelled; `Promise.retry` with a callback that throws | runs anyway; doesn't retry | doesn't run, or stops; retries |
| `throw 5`, `throw e` in a `catch`, and errors that pass through `await`, `finally` or a generator | each time a script position is written before the text (`a:3: a:9: boom`), and a number becomes a text, so `e === 5` is false | the value arrives as it was. `throw "text"` still puts the position of the `throw` before the text |
| `break` or `return` in a loop over a generator | the generator stays where it is, and its `finally` never runs | the generator is closed, as in JavaScript: its `finally` runs, and it has no more values. An error that leaves the loop doesn't close it, and neither does `const [first] = generator()` |
| `finally` in an async function that is cancelled | never runs | runs, in a thread of its own |
| Loop variables such as `table` or `type`, where roblox-ts allows them (`for (const [type, n] of map)`) | can break methods such as `push` in the loop | the variable gets another name (`_table`) |
| Loop variables that Luau can't have, such as `$i` | can crash the compiler | an error at the name |
| `<_Component />` | a host element named `_Component` | the component, as TypeScript checks it |
| JSX entity that is no character (`&#x110000;`) | the compiler crashes | an error at its place |
| A Rojo project in a folder of the sources | the first build writes other import paths than the second, and a deleted one still counts | the same paths in every build |
| Packages behind a link (pnpm, Bun, workspaces) | Roblox's types aren't recognised, which changes the output | the same output as without links |
| Error for a `@ts-ignore` comment | underlines everything after it too | underlines the comment |

A package that has generators and is built with rbxts-rs needs the runtime library of rbxts-rs, so it doesn't work in a
project that is built with roblox-ts. Packages built with roblox-ts work here.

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

An unhandled error in an `async` function comes with the stack trace of the place that threw it and of each `await` that
it went through, and a table shows its fields. roblox-ts prints the text, or the address of the table, and where the
promise was made.

The runtime library says which module failed to load and which script imported it, which promise was cancelled while
something awaited it, and that a package was built by another version of the compiler, if it asks for something that isn't
there.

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
- `try` with only a `catch` is a `pcall` and an `if`, and a returned value is no longer packed into a table. Without an
  error it takes a third to 60 % of the time (measured with Luau alone, not in Roblox).

  ```ts
  try {
  	return load(key);
  } catch (e) {
  	warn(e);
  }
  ```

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

  -- rbxts-rs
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
- A call of an `async` function takes half the time, an `await` that waits a fifth, and `Promise.delay` no longer gets
  slower with the number of delays (measured with Luau alone, not in Roblox). A settled promise of an `async` function
  holds 0.6 KB instead of 2.5 KB.

## TypeScript 7

Type checking follows TypeScript 7 instead of TypeScript 5. [Upgrading](upgrading.md) lists what that changes.
