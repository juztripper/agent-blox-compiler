# Design

Why the compiler is built the way it is. For people who work on it or write plugins. [`internals.md`](internals.md) describes the parts in detail,
[`tsrs.md`](tsrs.md) the TypeScript compiler underneath, and
[`crates/rbxts_plugin/README.md`](../crates/rbxts_plugin/README.md) how to write a plugin.

## A build

1. **Load:** read the tsconfig, then read, parse, bind and resolve the program in parallel.
2. **Check:** report the errors of the project's own files. Declaration files are only checked as far as the project
   uses them. The files that pass are still transformed after an error, to report theirs too. This is the only check:
   plugins read its diagnostics, and never check again.
3. **Set up plugins:** each plugin reads its configuration and makes the state that its hooks share.
4. **Transform:** each file becomes a Luau tree, diagnostics, and one part per plugin.
5. **Finish plugins:** each plugin merges its parts in file order, fills in its late strings and queues its artifacts.
6. **Render** the Luau trees to text. This comes after step 5 because the text of a late string is only known then.
7. **Write** what changed: the Luau, the `include` folder and the plugins' artifacts.

A build with an error writes nothing.

## The transform

`rbxts_transform` is a port of roblox-ts's `src/TSTransformer`, with a Rust module for each TypeScript file and the
same names in snake_case, so that the two can be read side by side. A comment that starts with `// rbxts-rs:` marks a
place that behaves differently on purpose; [`differences.md`](differences.md) lists what that changes in the output.

- An expression becomes a Luau expression and the statements that have to run before it. Those are collected in the
  `Prereqs` that every function is given.
- `TransformState` holds what belongs to one file, `MultiTransformState` what the files of one checker share.
- `MacroManager` finds the globals of `@rbxts/compiler-types` and maps them to their macros. There is one per checker,
  because each checker has symbols of its own for merged globals.
- Plugins are asked where calls, accesses, assignments and classes are transformed, before roblox-ts's own macros.
- An unused import is left out based on the original program, after its file was checked. A plugin can keep one
  (`mark_import_used`), or have one removed (`request_import_elision`).

## Working with tsrs

- **Handles:** `P<T>` can be copied, lives as long as the process and compares by identity, so nodes, symbols and types
  can be the keys of ordinary maps.
- **Only parsed nodes have types.** The checker knows nothing about a node that was made afterwards. That is why plugins
  return Luau, and do not rewrite TypeScript.
- **A checker belongs to one thread.** Types, signatures and merged symbols are different objects in each checker.
  Nodes and the symbols that the binder made are shared. What crosses checkers has to be a string, a file index, a node
  or a binder symbol. The compiler can not enforce this.
- **`Program::get_type_checker` holds a lock** that can not be taken twice: ask the program for no diagnostics while
  holding it.
- **Memory is only freed in watch mode.** A single build keeps everything until it exits, which is faster. Watch mode
  frees the programs and checkers that it replaced.
- **Positions are UTF-8 byte offsets.** What reaches the output or a plugin goes through the UTF-16 map, because
  TypeScript counts that way.
- **`Node::text()` panics** for some kinds, such as `QualifiedName`. Read the source text of the node instead.

## Threads

The program is read, parsed and bound in parallel. Files are then checked and transformed in groups, one per checker
(`--checkers`), each on a thread of its own with a stack of 512 MiB (`rbxts_project::STACK_SIZE`).

**The output is the same for any number of checkers.** Nothing may depend on which checker had a file or which was done
first. State across files is merged after the transform, in the order of the files.

## Diagnostics

Every message is a tsrs `Diagnostic`, whether it comes from the checker, from roblox-ts's own checks or from a plugin,
and is printed the way TypeScript 7.1 prints its own. roblox-ts's messages keep their codes and mostly their texts.

Colour, code frames and the summary follow `tsc`: on in a terminal, off with `NO_COLOR`, on with `FORCE_COLOR`, and
the tsconfig's `pretty` decides about the summary. Lines end with `\n` on every system.

## Plugins

Plugins are Rust, and compiled into the compiler. They tell it up front which nodes they want (`Interest`), so that no
other node costs anything.

**The three parts.** A `Plugin` exists once per build. It makes one `PluginInstance` per checker, which stays on that
checker's thread, and each instance makes one `FilePart` per file. `setup` runs before the transform and makes the
`Shared` state, `finish` runs after it with all parts, in file order. What has to be merged across files goes into the
parts, never into an instance.

**Lowering the user's code.** A hook sees the original nodes and returns Luau. For code that the user wrote it calls back
into the transform (`compile_expr`, `compile_call`, `compile_object_literal`, …), so that evaluation order, optional
chains and method calls work as everywhere else.

**Being called again.** Those calls can reach the same instance again. Its hooks take `&self`, and its caches are
`RefCell`s that must not be borrowed across such a call.

**Order.** Plugins are asked in the order in which they were registered, and the first that takes a node has it. With
`RBXTS_PLUGIN_CLAIMS=all` every one is asked, and two that want the same node are an error. `begin_file`, `class` and
`end_file` run for all of them.

**Errors.** `Err(Abort)` can only be made by reporting a diagnostic. The node becomes `nil` or nothing, and the transform
goes on to find more. A panic is caught per file and reported with the plugin's name. `Fatal` from `setup` or `finish`
stops the build.

**Configuration.** A plugin with `PluginInfo::tsconfig_transform` is on when the tsconfig's `plugins` name it. An entry
that no plugin claims is an error. Files and environment variables are read through the context, which records them as
inputs of the build.

**Luau's limits.** Luau allows 200 locals in a function and has a few more limits. Luau's own compiler reads every file
we write, and a file that it refuses is an error at the code that causes it. Values from `hoist_spillable` move into one
table before it reports an error. `live_before_statement` tells a plugin exactly how many locals and registers are in
use at a statement; `tests/live.rs` compares its answers with Luau's own compiler. A small callback in which it was
asked is not written into its loop, because that would change the answer.

**Registration.** A project with plugins has a small crate of its own:

```rust
fn main() -> std::process::ExitCode {
    rbxts_cli::Cli::new().plugin(my_plugins::PrintLine).run()
}
```

**Stability.** A plugin is compiled against one version of the compiler and moves with it. Methods can change in any
release. The three parts, the order and the rules for errors are meant to stay.

## Rebuilds

**Any build leaves what a clean build would.** `rbxts-bench watch-parity` checks that: it plays a script of edits, and
compares the output after every step with a clean build of the same sources.

**What is transformed again:**

- changed files, and every file that reaches them through imports, type-only ones included;
- every file, when a changed one declares globals, as a script file or with `declare global`;
- files that use a module, when a file that augments it changed;
- files whose output is missing;
- every file, when an input of the build changed: the tsconfig, the Rojo project, or a file or variable that a plugin
  read.

roblox-ts does not have the rules for globals and augmentations. `RBXTS_DEP_AUDIT=1` records the declarations that each
file really used, and reports those that no rule covers.

**Plugins.** The parts of files that did not change are kept, so `finish` always sees all of them, and what a deleted
file added is gone. The compiler keeps a plugin's `State`, and only replaces it after a build without errors.
Patterns given to `record_glob` are matched again when files come or go, and a new result runs `finish` again.

**Writing.** First the Luau, the `include` folder and other files, then the plugins' artifacts, then deletions, then the
saved state. Each file is written next to its target and renamed over it, so that Rojo never sees half a file and
every state in between can be loaded. A rename that another program blocks is tried again, and reported if it keeps
failing.

**Watching.** The watcher follows the sources, the inputs of the build and the folders of plugins' patterns. Changes that
come together start one build. A build that fails, even with a panic, does not end watch mode. `--events json` prints
what happens for other programs.
