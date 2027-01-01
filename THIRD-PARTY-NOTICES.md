# Third-party notices

agent-blox-compiler is MIT-licensed (`LICENSE`). It is a copy of [rbxts-rs](https://github.com/apemallet/rbxts-rs) 0.3.1
by apemallet, which is based on [rbxts-rs/rbxts-rs](https://github.com/rbxts-rs/rbxts-rs) by Catargo, and `LICENSE` has
the copyright line of the rbxts-rs authors. It is a port of roblox-ts and of packages roblox-ts uses, it bundles some of
their files, it builds on tsrs, a port of TypeScript, and it compiles in Luau's compiler. This file lists those works,
what this compiler takes from each, and their licenses.

The folder [`licenses`](licenses) has the full texts that go with every program that we give away: those of tsrs and
TypeScript, and those of all Rust packages from crates.io, which are not copied into this repository.
`node tools/licenses.mjs` writes it. The packages of a release hold this file and that folder.

## roblox-ts

- **Source:** <https://github.com/roblox-ts/roblox-ts>, version 3.0.0 and later, up to the commit in
  [`tools/roblox-ts-commit`](tools/roblox-ts-commit).
- **Used in:** `crates/rbxts_transform` (a port of `src/TSTransformer`, the diagnostics' texts in
  `src/Shared/diagnostics.ts` and the build pipeline of `src/Project`), `crates/rbxts_project` (`src/Project`'s
  setup), `crates/rbxts_cli` (`src/CLI`); `crates/rbxts_transform/include/RuntimeLib.luau` is roblox-ts's runtime
  library, bundled with changes (with roblox-ts's license beside it). Test fixtures hold sources from roblox-ts's tests
  project (`crates/rbxts_transform/tests/fixtures/loops/src/shared/loop.spec.ts`) and outputs stock roblox-ts wrote
  (the `expected/` folders and `expected-stdout.txt` files).
- **License:** MIT.

```text
MIT License

Copyright (c) 2018-2026 roblox-ts

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

## @roblox-ts/luau-ast, @roblox-ts/path-translator, @roblox-ts/rojo-resolver

- **Source:** the npm packages `@roblox-ts/luau-ast` 2.1.2, `@roblox-ts/path-translator` 1.1.1 and
  `@roblox-ts/rojo-resolver` 1.3.0 (<https://github.com/roblox-ts>).
- **Used in:** `crates/rbxts_luau` (luau-ast: the Luau syntax tree, its builders and renderer),
  `crates/rbxts_project/src/path_translator.rs` (path-translator) and `crates/rbxts_project/src/rojo.rs`
  (rojo-resolver).
- **License:** MIT, the same text as roblox-ts's above, each package with the copyright line:

```text
Copyright (c) 2022 roblox-ts
```

## roblox-lua-promise

- **Source:** roblox-lua-promise by Eryn L. K. (evaera), as roblox-ts bundles it in its `include` folder.
- **Used in:** `crates/rbxts_transform/include/Promise.luau`, bundled with the changes listed at its top (the
  runtime include that rbxtsc copies into a project). Its specs are in `crates/rbxts_transform/tests/runtime/upstream`.
- **License:** MIT, the same text as roblox-ts's above, with the copyright line:

```text
Copyright (c) 2019 Eryn L. K.
```

## yargs and yargs-parser

- **Source:** the npm packages `yargs` 18.2.0 and `yargs-parser` 22.0.0, as roblox-ts's CLI uses them.
- **Used in:** `crates/rbxts_cli/src/yargs.rs`, a port of the parts of both that roblox-ts's `rbxtsc` reaches.
- **License:** yargs: MIT, the same terms as roblox-ts's above, with the copyright line:

```text
Copyright 2010 James Halliday (mail@substack.net); Modified work Copyright 2014 Contributors (ben@npmjs.com)
```

yargs-parser: ISC.

```text
Copyright (c) 2016, Contributors

Permission to use, copy, modify, and/or distribute this software
for any purpose with or without fee is hereby granted, provided
that the above copyright notice and this permission notice
appear in all copies.

THE SOFTWARE IS PROVIDED "AS IS" AND THE AUTHOR DISCLAIMS ALL WARRANTIES
WITH REGARD TO THIS SOFTWARE INCLUDING ALL IMPLIED WARRANTIES
OF MERCHANTABILITY AND FITNESS. IN NO EVENT SHALL THE AUTHOR BE
LIABLE FOR ANY SPECIAL, DIRECT, INDIRECT, OR CONSEQUENTIAL DAMAGES
OR ANY DAMAGES WHATSOEVER RESULTING FROM LOSS OF USE, DATA OR PROFITS,
WHETHER IN AN ACTION OF CONTRACT, NEGLIGENCE OR OTHER TORTIOUS ACTION,
ARISING OUT OF OR IN CONNECTION WITH THE USE OR PERFORMANCE OF THIS SOFTWARE.
```

## Node.js

- **Source:** <https://github.com/nodejs/node>.
- **Used in:** `crates/rbxts_project/src/nodepath.rs`, Node's `path` module (`win32` and `posix`) as the ported
  packages rely on it; `crates/rbxts_cli/src/locale_time_table.rs`, the time formats Node v23.10.0 prints per locale
  (`toLocaleTimeString`, from its ICU 76.1 with CLDR 46.0 data; see Unicode below).
- **License:** MIT: <https://github.com/nodejs/node/blob/main/LICENSE>, with the copyright lines
  "Copyright Node.js contributors. All rights reserved." and, for the parts from the joyent/node repository,
  "Copyright Joyent, Inc. and other Node contributors. All rights reserved."

## Unicode CLDR (through Node's ICU)

- **Used in:** `crates/rbxts_cli/src/locale_time_table.rs`: per-locale time formats derived from CLDR 46.0 data.
- **License:** Unicode License v3, "Copyright © 2016-2025 Unicode, Inc.":
  <https://www.unicode.org/license.txt> (also in Node's `LICENSE`, under ICU).

## tsrs

- **Source:** <https://github.com/oxc-project/tsrs>, a Rust port of TypeScript 7, pinned to a release in
  `Cargo.toml`.
- **Used in:** every crate that reads TypeScript, as a Cargo git dependency (not copied into this repository).
  Diagnostic texts that this compiler prints come from it.
- **License:** Apache License 2.0: [`licenses/tsrs-LICENSE.txt`](licenses/tsrs-LICENSE.txt). Its `NOTICE` file, with
  TypeScript's notices for others, is [`licenses/tsrs-NOTICE.txt`](licenses/tsrs-NOTICE.txt). It begins:

```text
tsrs
Copyright 2026 Max Schwenk and the tsrs contributors

tsrs is a Rust port of the TypeScript 7 type checker (the Go implementation in microsoft/TypeScript, `tsc/internal`).
It is a derivative work of TypeScript, Copyright (c) Microsoft Corporation, which is licensed under the Apache
License, Version 2.0 (see LICENSE); the bundled lib.*.d.ts files and the structure of the code come from that
project. The tsrs binary embeds those lib.*.d.ts files. TypeScript's notices for third-party material follow,
unchanged from TypeScript's NOTICE.txt.
```

Parts of `tsrs_core` derive from code by The Go Authors (`gocompat`'s tables from Go's `strconv`, and `glob`). They are
under Go's BSD-style license: [`licenses/Go-LICENSE.txt`](licenses/Go-LICENSE.txt).

## mimalloc

- **Source:** <https://github.com/microsoft/mimalloc>, from the sources in the `libmimalloc-sys2` crate. `mimalloc-safe`
  (<https://crates.io/crates/mimalloc-safe>) connects it to Rust.
- **Used in:** `crates/rbxts_cli`, as the memory allocator of every `rbxtsc` program.
- **License:** MIT, Copyright (c) 2018-2025 Microsoft Corporation, Daan Leijen, and, for the two crates, Copyright 2019
  Octavian Oncescu. Both texts are in [`licenses/rust-packages.txt`](licenses/rust-packages.txt).

## Rust's standard library

- **Source:** <https://github.com/rust-lang/rust>. Every Rust program contains parts of it.
- **License:** MIT, the same text as roblox-ts's above, with "Copyright (c) The Rust Project Contributors", or Apache
  License 2.0.

## TypeScript

- **Source:** <https://github.com/microsoft/TypeScript>, Copyright (c) Microsoft Corporation.
- **Used in:** TypeScript's diagnostic message texts in test fixtures (stock roblox-ts's output, `stock-stdout.txt`,
  and rbxtsc's, `expected-stdout.txt`).
- **License:** Apache License 2.0, the same text as tsrs's; third-party notices in the `ThirdPartyNoticeText.txt` of the
  `typescript` npm package.

## Luau

- **Source:** Luau's compiler (<https://github.com/luau-lang/luau>, release 0.740), from the sources of the
  `luau0-src` crate 0.22.0+luau740 (<https://github.com/mlua-rs/luau-src-rs>).
- **Used in:** `crates/rbxts_luau_check`, which builds Luau's compiler from those sources and links it in, so every
  `rbxtsc` binary contains it (`rbxts_transform` checks emitted Luau against Luau's limits with it).
- **License:** MIT, as the `luau0-src` crate's `LICENSE` gives it:

```text
MIT License

Copyright (c) 2022-2025 Aleksandr Orlenko (luau-src crate)
Copyright (c) 2019-2024 Roblox Corporation
Copyright (c) 1994–2019 Lua.org, PUC-Rio.

Permission is hereby granted, free of charge, to any person obtaining a copy of
this software and associated documentation files (the "Software"), to deal in
the Software without restriction, including without limitation the rights to
use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies
of the Software, and to permit persons to whom the Software is furnished to do
so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```
