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
| Packages behind a link (pnpm, Bun, workspaces) | Roblox's types aren't recognised, which changes the output | the same output as without links |
| Error for a `@ts-ignore` comment | underlines everything after it too | underlines the comment |

## Comments and directives

- The comments of class members are in the output, as those of statements are.
- `removeComments` keeps directives such as `//!native`.
- A directive that Luau would ignore gets a warning: a misspelled one, `// !native`, or one below the first code.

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
  local lefts = table.create(#list)
  for _k, item in list do
  	lefts[_k] = item.left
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

## TypeScript 7

Type checking follows TypeScript 7 instead of TypeScript 5. [Upgrading](upgrading.md) lists what that changes.
