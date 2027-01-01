# Output for programs

`rbxtsc --json` prints one JSON object on each line of stdout, and nothing else there. It works with `build`, with
`check`, which reports errors and writes nothing, and with `--watch`. The exit code is 0 or 1, as without it.

```
{"event":"diagnostic","severity":"error","code":"TS2339","file":"src/shop.ts","line":5,"column":22,"endLine":5,"endColumn":28,"message":"Property 'length' does not exist on type 'Item[]'.","hint":"Write `items.size()`.","source":"\tconst count = items.length;"}
{"event":"build-end","gen":0,"ok":false,"errors":1,"warnings":0,"all":true,"transformed":1,"written":[],"deleted":[]}
```

## `diagnostic`

| | |
| --- | --- |
| `severity` | `error` or `warning` |
| `code` | TypeScript's (`TS2339`), the name of an error of roblox-ts (`noForInStatement`), or `roblox-ts` for one about the project. It stays the same when the text changes. |
| `file` | from the working directory, with `/`. An error about the project as a whole has no file, line or `source`. |
| `line`, `column`, `endLine`, `endColumn` | from 1. Columns count UTF-16 units, as editors do. The end is behind the last character. |
| `message` | the text, which can have several lines |
| `hint` | what to write instead, when the compiler knows |
| `source` | the line of source text that the error starts on |
| `related` | other places that explain the error: `file`, `line`, `column`, `endLine`, `endColumn`, `message` |

The errors of all files come at once, sorted by file and place. But a file with a type error is not looked at further:
roblox-ts's own errors in it, such as `#name`, come after its type errors are gone. Files that Luau refuses, such as one with 201 local
variables in a function, are reported when there are no other errors.

## `build-end`

After the diagnostics of a build. `ok` says whether it succeeded: nothing is written otherwise. `written` and
`deleted` are full paths, `transformed` is the number of files that were compiled, and `all` whether that was every file.
A run that can't start, because of a wrong argument or a missing tsconfig, only prints its error.

A folder that the watcher can't watch, for example when the system has no file watches left, is a `diagnostic` with the
code `watch`, which counts as no error of the build.

With `--watch` there is a `build-start` before each build. `gen` counts the builds from 0, and `changes` are the full
paths that started one. `--events json` is the older form of this: the same events, with the errors as text between them.
