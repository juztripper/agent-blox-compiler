# Security

**Please tell us in private first.** On GitHub, open the tab "Security" of this repository and press "Report a vulnerability".
Only the maintainer reads it. If there is no such button, [open an issue](https://github.com/juztripper/agent-blox-compiler/issues/new/choose)
that says only that you have something private. Leave out what it is.

What belongs there:

- TypeScript that becomes Luau which does something else, in a way that a cheater can use. For example a check on the server that
  is in the code and missing in the game
- a file, a package or a comment that makes `rbxtsc` run a program, or write outside of the project's own folders
- something in our releases or in the npm package that is not built from this repository, or an install that loads something
  from another place than our releases

Other wrong Luau is a bug like any other. [Open an issue](https://github.com/juztripper/agent-blox-compiler/issues/new/choose) for it.

Say what somebody would do, step by step, and what `rbxtsc --build-info` prints. Leave out keys, passwords and the names of
players.

The newest version is the only one that gets repairs.
