//! rbxts-rs: what to write instead of the JavaScript, Node, browser and plain Luau that TypeScript's errors are about.
//!
//! TypeScript says that `console` or `list.length` does not exist, and advises another `lib` or `@types/node`, which
//! no Roblox project can use. [`with_hint`] drops that advice and adds a line that starts with `Suggestion:`, as the
//! ones of roblox-ts's own errors do. Editors don't show it: it is only in rbxtsc's output.
//!
//! A wrong hint is worse than none. So a name counts only when TypeScript could not find it, a member by the type that
//! it is looked up on, and `rbxts_cli`'s tests compile what the hints say (`tests/fixtures/messages` and
//! `tests/fixtures/messages_fixed`).

use std::path::Path;

use tsrs_ast::{
    Diagnostic, DiagnosticExt, Kind, Node, SourceFile, SymbolFlags, new_diagnostic, new_diagnostic_from_text,
};
use tsrs_checker::{Checker, SignatureKind, Type, TypeFlags};
use tsrs_compiler::{Context, Program};
use tsrs_core::tspath::normalize_path;
use tsrs_core::{CompilerOptions, P, TextRange, get_spelling_suggestion_for_strings, try_parse_pattern};
use tsrs_diagnostics::Category;

use crate::util::traversal::source_file_of;

use super::diagnostics::{new_ad_hoc_message, node_range, source_text};

/// What to write for a member: (its name, the text). `{r}` is the value that the member is looked up on.
type Table = &'static [(&'static str, &'static str)];

/// Globals of JavaScript, browsers and Node, `name` or `name.member`.
const GLOBALS: Table = &[
    ("console.warn", "Write `warn(...)`."),
    ("console.error", "Write `warn(...)`, or `throw \"text\"` to stop."),
    ("console", "Write `print(...)`."),
    ("setTimeout", "Write `task.delay(seconds, callback)`. It takes seconds, not milliseconds."),
    ("setInterval", "Write `task.spawn(callback)`, with `while (true) { task.wait(seconds); ... }` in the callback."),
    ("clearTimeout", "Write `task.cancel(thread)`, with the thread that `task.delay` returned."),
    ("clearInterval", "Write `task.cancel(thread)`, with the thread that `task.spawn` returned."),
    ("setImmediate", "Write `task.defer(callback)`."),
    ("queueMicrotask", "Write `task.defer(callback)`."),
    (
        "requestAnimationFrame",
        "Write `RunService.Heartbeat.Connect(callback)`, with `RunService` from \"@rbxts/services\".",
    ),
    ("Math.PI", "Write `math.pi`."),
    ("Math.E", "Write `math.exp(1)`."),
    ("Math.trunc", "Write `math.modf(value)[0]`."),
    ("Math.hypot", "Write `math.sqrt(x ** 2 + y ** 2)`."),
    ("Math.cbrt", "Write `value ** (1 / 3)`."),
    ("Math.log2", "Write `math.log(value, 2)`."),
    ("JSON.stringify", "Write `HttpService.JSONEncode(value)`, with `HttpService` from \"@rbxts/services\"."),
    ("JSON.parse", "Write `HttpService.JSONDecode(text)`, with `HttpService` from \"@rbxts/services\"."),
    ("Object.keys", "Write `for (const [key] of pairs(object))`."),
    ("Object.values", "Write `for (const [, value] of pairs(object))`."),
    ("Object.entries", "Write `for (const [key, value] of pairs(object))`."),
    ("Object.assign", "Write `{ ...first, ...second }`."),
    ("Object.freeze", "Write `table.freeze(object)`."),
    ("Object.fromEntries", "Write `new Map(entries)`."),
    ("Object", "Write `pairs(object)` in a for-of loop to go through an object."),
    ("Number.isInteger", "Write `value % 1 === 0`."),
    ("Number.isNaN", "Write `value !== value`, which only NaN is."),
    ("Number.MAX_VALUE", "Write `math.huge`."),
    ("Number.POSITIVE_INFINITY", "Write `math.huge`."),
    ("Number.NEGATIVE_INFINITY", "Write `-math.huge`."),
    ("Number.MAX_SAFE_INTEGER", "Write `2 ** 53 - 1`."),
    ("Number", "Write `tonumber(text)`, which is `undefined` when the text is no number."),
    ("parseInt", "Write `tonumber(text)`, which is `undefined` when the text is no number."),
    ("parseFloat", "Write `tonumber(text)`, which is `undefined` when the text is no number."),
    ("isNaN", "Write `value !== value`, which only NaN is."),
    ("NaN", "Write `0 / 0`."),
    ("Infinity", "Write `math.huge`."),
    ("String.fromCharCode", "Write `string.char(code)`."),
    ("String", "Write `tostring(value)`."),
    ("Boolean", "Write `!!value`, or compare with `undefined`."),
    ("BigInt", "Use a number. It holds whole numbers up to 2^53 exactly."),
    ("Date.now", "Write `os.time()` for seconds, or `DateTime.now().UnixTimestampMillis`."),
    ("Date", "Write `os.time()` for seconds, or `DateTime.now()`."),
    ("performance", "Write `os.clock()`, which is in seconds."),
    ("RegExp", "Use a Luau string pattern, such as `text.match(\"%d+\")`."),
    (
        "fetch",
        "Write `HttpService.RequestAsync({ Url: url })` on the server, with `HttpService` from \"@rbxts/services\".",
    ),
    ("XMLHttpRequest", "Write `HttpService.RequestAsync({ Url: url })` on the server."),
    ("localStorage", "Use `DataStoreService` on the server, from \"@rbxts/services\"."),
    ("sessionStorage", "Keep the value in a variable of a module."),
    ("document", "There is no web page. Show Instances, such as `new Instance(\"Frame\")`, in the player's PlayerGui."),
    ("window", "There is no web page. Show Instances, such as `new Instance(\"Frame\")`, in the player's PlayerGui."),
    ("alert", "There is no web page. Show a TextLabel in the player's PlayerGui."),
    ("module", "Write `export` before what other files import."),
    ("exports", "Write `export` before what other files import."),
    ("process", "Roblox has no processes. Keep settings in a module, or in attributes of an Instance."),
    ("structuredClone", "Write `table.clone(object)`. It copies one level."),
    ("crypto", "Write `HttpService.GenerateGUID(false)` for an ID, with `HttpService` from \"@rbxts/services\"."),
    ("Uint8Array", "Write `buffer.create(size)`."),
    ("ArrayBuffer", "Write `buffer.create(size)`."),
    ("Buffer", "Write `buffer.create(size)`."),
    ("EventEmitter", "Use a BindableEvent, or the package @rbxts/signal."),
    ("nil", "Write `undefined`."),
    ("self", "Write `this`."),
    ("workspace", "Write `import { Workspace } from \"@rbxts/services\"`."),
];

/// Errors of JavaScript, as values.
const ERRORS: [&str; 6] = ["Error", "TypeError", "RangeError", "SyntaxError", "ReferenceError", "EvalError"];

/// `Math`'s functions that `math` has too.
const MATH: [&str; 22] = [
    "abs", "acos", "asin", "atan", "atan2", "ceil", "cos", "cosh", "exp", "floor", "log", "log10", "max", "min", "pow",
    "random", "round", "sign", "sin", "sinh", "sqrt", "tan",
];

const STRING: Table = &[
    ("length", "Write `{r}.size()`."),
    ("toUpperCase", "Write `{r}.upper()`."),
    ("toLowerCase", "Write `{r}.lower()`."),
    ("trim", "Write `{r}.gsub(\"^%s*(.-)%s*$\", \"%1\")[0]`."),
    ("trimStart", "Write `{r}.gsub(\"^%s+\", \"\")[0]`."),
    ("trimEnd", "Write `{r}.gsub(\"%s+$\", \"\")[0]`."),
    ("charAt", "Write `{r}.sub(place, place)`. The first character has the place 1."),
    ("at", "Write `{r}.sub(place, place)`. The first character has the place 1, the last one -1."),
    ("charCodeAt", "Write `{r}.byte(place)[0]`. The first character has the place 1."),
    ("indexOf", "Write `{r}.find(part, 1, true)[0]`. It is `undefined` when the part is missing, and counts from 1."),
    ("search", "Write `{r}.find(pattern)[0]`, with a Luau string pattern."),
    ("includes", "Write `{r}.find(part, 1, true)[0] !== undefined`."),
    ("startsWith", "Write `{r}.sub(1, part.size()) === part`."),
    ("endsWith", "Write `{r}.sub(-part.size()) === part`."),
    ("slice", "Write `{r}.sub(first, last)`. It counts from 1, and includes the last character."),
    ("substring", "Write `{r}.sub(first, last)`. It counts from 1, and includes the last character."),
    ("substr", "Write `{r}.sub(first, last)`. It counts from 1, and includes the last character."),
    ("replace", "Write `{r}.gsub(pattern, by, 1)[0]`, with a Luau string pattern."),
    ("replaceAll", "Write `{r}.gsub(pattern, by)[0]`, with a Luau string pattern."),
    ("padStart", "Write `string.format(\"%05d\", value)` for zeros, or `\" \".rep(count) + {r}`."),
    ("padEnd", "Write `{r} + \" \".rep(count)`."),
    ("repeat", "Write `{r}.rep(count)`."),
    ("concat", "Write `{r} + other`."),
    ("localeCompare", "Write `{r} < other`."),
    ("toString", "It is a string already."),
];

const NUMBER: Table = &[
    ("toFixed", "Write `string.format(\"%.2f\", {r})`."),
    ("toString", "Write `tostring({r})`."),
    ("toLocaleString", "Write `tostring({r})`."),
];

const ARRAY: Table = &[
    ("length", "Write `{r}.size()`."),
    ("slice", "Copy with `[...{r}]`, or take a part with `{r}.filter((_, i) => i >= first && i < last)`."),
    ("splice", "Write `{r}.remove(index)` or `{r}.insert(index, value)`, for one value each."),
    ("concat", "Write `[...{r}, ...other]`."),
    ("reverse", "Write a loop that counts down from `{r}.size() - 1`."),
    ("at", "Write `{r}[index]`, and `{r}[{r}.size() - 1]` for the last value."),
    ("flat", "Write `{r}.forEach((part) => result.push(...part))`, with `result` a new list."),
    ("flatMap", "Write `{r}.forEach((item) => result.push(...parts(item)))`, with `result` a new list."),
    ("fill", "Write `new Array(count, value)`."),
    ("lastIndexOf", "Write a loop that counts down from `{r}.size() - 1`."),
    ("reduceRight", "Write a loop that counts down from `{r}.size() - 1`."),
    ("findLast", "Write a loop that counts down from `{r}.size() - 1`."),
    ("findLastIndex", "Write a loop that counts down from `{r}.size() - 1`."),
    ("keys", "Write `{r}.forEach((value, index) => { ... })`."),
    ("entries", "Write `{r}.forEach((value, index) => { ... })`."),
    ("values", "Write `for (const value of {r})`."),
    ("toString", "Write `{r}.join(\", \")`."),
    ("toSorted", "Write `[...{r}].sort(isBefore)`."),
];

/// Members that only a changeable array has.
const READONLY_ARRAY: Table = &[
    ("push", "A readonly array does not change. Write `[...{r}, value]`."),
    ("unshift", "A readonly array does not change. Write `[value, ...{r}]`."),
    ("sort", "A readonly array does not change. Write `[...{r}].sort()`."),
    ("pop", "A readonly array does not change. Copy it with `[...{r}]` first."),
    ("shift", "A readonly array does not change. Copy it with `[...{r}]` first."),
    ("insert", "A readonly array does not change. Copy it with `[...{r}]` first."),
    ("remove", "A readonly array does not change. Copy it with `[...{r}]` first."),
    ("clear", "A readonly array does not change. Write `[]`."),
];

const MAP: Table = &[
    ("keys", "Write `for (const [key] of {r})`."),
    ("values", "Write `for (const [, value] of {r})`."),
    ("entries", "Write `for (const [key, value] of {r})`."),
    ("length", "Write `{r}.size()`."),
];

const SET: Table = &[
    ("keys", "Write `for (const value of {r})`."),
    ("values", "Write `for (const value of {r})`."),
    ("entries", "Write `for (const value of {r})`."),
    ("length", "Write `{r}.size()`."),
];

const ARRAY_CONSTRUCTOR: Table = &[
    ("isArray", "Write `typeIs(value, \"table\")`."),
    ("from", "Write `[...values]`."),
    ("of", "Write `[first, second]`."),
];

/// Luau's `table` and `string` libraries, for what values have as methods.
const TABLE: Table = &[
    ("insert", "Write `list.push(value)`, or `list.insert(index, value)`."),
    ("remove", "Write `list.remove(index)`. Indices start at 0."),
    ("concat", "Write `list.join(separator)`."),
    ("find", "Write `list.indexOf(value)`. It is -1 when the value is missing."),
    ("unpack", "Write `...list`."),
    ("pack", "Write `[...values]`."),
    ("getn", "Write `list.size()`."),
];
const STRING_LIBRARY: Table = &[("len", "Write `text.size()`.")];

const FUNCTION: Table = &[
    ("bind", "Write `(...args) => {r}(...args)`."),
    ("call", "Write `{r}(...args)`."),
    ("apply", "Write `{r}(...args)`."),
];

const INSTANCE: Table = &[
    ("addEventListener", "Connect to one of its events: `{r}.AncestryChanged.Connect(callback)`."),
    ("on", "Connect to one of its events: `{r}.AncestryChanged.Connect(callback)`."),
    ("appendChild", "Write `child.Parent = {r}`."),
    ("remove", "Write `{r}.Destroy()`."),
    ("children", "Write `{r}.GetChildren()`."),
    ("parentNode", "Write `{r}.Parent`."),
];

const REACT_HOOKS: [&str; 9] = [
    "useState",
    "useEffect",
    "useRef",
    "useMemo",
    "useCallback",
    "useContext",
    "useReducer",
    "useBinding",
    "useLayoutEffect",
];

/// Types with some of `add`, `sub`, `mul` and `div` in place of operators.
const MATH_TYPES: [&str; 8] =
    ["Vector3", "Vector2", "CFrame", "UDim2", "UDim", "Vector3int16", "Vector2int16", "vector"];

fn look_up(table: Table, name: &str) -> Option<&'static str> {
    table.iter().find(|(key, _)| *key == name).map(|(_, text)| *text)
}

/// Gives the errors of the checker in `diagnostics` their hints ([`with_hint`]), and drops what only follows from them:
/// `list.flatMap((item) => ...)` is an error about `flatMap`, and another one about the type of `item`.
pub fn add_hints(program: &'static Program, ctx: &Context, diagnostics: &mut Vec<P<Diagnostic>>) {
    let mut by_file: rustc_hash::FxHashMap<P<SourceFile>, Vec<usize>> = Default::default();
    for (i, d) in diagnostics.iter().enumerate().filter(|(_, d)| d.category() == Category::Error && d.code() > 0) {
        // only a file of the program has a checker (the tsconfig has none)
        if let Some(file) = d.file().filter(|file| program.get_source_file_by_path(file.path()) == Some(*file)) {
            by_file.entry(file).or_default().push(i);
        }
    }
    let mut follow_ups: rustc_hash::FxHashSet<P<Diagnostic>> = Default::default();
    #[expect(clippy::iter_over_hash_type, reason = "each file's errors only change in their place")]
    for (file, errors) in by_file {
        let mut checker = program.get_type_checker_for_file_exclusive(ctx, file);
        let options = program.options();
        let missing: Vec<TextRange> = errors
            .iter()
            .map(|&i| diagnostics[i])
            .filter(|d| matches!(d.code(), 2304 | 2307 | 2339 | 2349 | 2550 | 2551 | 2584))
            .filter_map(|d| d.loc())
            .collect();
        for i in errors {
            let diagnostic = diagnostics[i];
            if diagnostic.code() == 7006 && is_parameter_of_missing(file, diagnostic, &missing) {
                follow_ups.insert(diagnostic);
            } else if let Some(with_hint) = with_hint(&mut checker, options, diagnostic) {
                diagnostics[i] = with_hint;
            }
        }
    }
    diagnostics.retain(|d| !follow_ups.contains(d));
}

/// Whether a parameter without a type is one of a callback given to something that does not exist: of the function that is
/// the argument, not of one inside it.
fn is_parameter_of_missing(file: P<SourceFile>, diagnostic: P<Diagnostic>, missing: &[TextRange]) -> bool {
    let Some(mut node) = diagnostic.pos().zip(diagnostic.end()).and_then(|(pos, end)| node_at(file, pos, end)) else {
        return false;
    };
    let mut functions = 0;
    while let Some(parent) = node.parent() {
        functions += usize::from(tsrs_ast::is_function_like(Some(node)));
        if functions > 1 || tsrs_ast::is_class_like(node) {
            return false;
        }
        if parent.kind() == Kind::CallExpression {
            let callee = parent.expression().map(|callee| node_range(callee).1);
            return callee.is_some_and(|callee| {
                missing.iter().any(|range| callee.pos() <= range.pos() && range.end() <= callee.end())
            });
        }
        node = parent;
    }
    false
}

/// `diagnostic` of TypeScript with a hint, and without advice that is wrong for Roblox; None when it stays as it is.
/// `checker` is the one of its file.
fn with_hint(checker: &mut Checker, options: P<CompilerOptions>, diagnostic: P<Diagnostic>) -> Option<P<Diagnostic>> {
    let file = diagnostic.file()?;
    let (pos, end) = (diagnostic.pos()?, diagnostic.end()?);
    let code = diagnostic.code();
    // "Did you forget to use 'await'?" It says so only where that would be right.
    let missing_await = diagnostic.related_information().iter().copied().find(|related| related.code() == 2773);
    if missing_await.is_none()
        && !matches!(
            code,
            2304 | 2307
                | 2339
                | 2345
                | 2349
                | 2362
                | 2363
                | 2365
                | 2550
                | 2551
                | 2552
                | 2580
                | 2583
                | 2584
                | 2591
                | 2693
                | 18046
        )
    {
        return None;
    }
    let node = node_at(file, pos, end)?;
    let mut hints = Hints { checker, options, has_guess: code == 2551, node };
    let hint = match missing_await {
        Some(at) => Some(hints.missing_await(at.pos().zip(at.end()).and_then(|(pos, end)| node_at(file, pos, end)))),
        None => hints.find(code),
    };
    let message = diagnostic.localize();
    // "Do you need to change your target library? …", "Do you need to install type definitions for node? …"
    let advice = message.find(" Do you need to ").filter(|_| matches!(code, 2550 | 2580 | 2583 | 2584 | 2591));
    // "Did you mean 'Rect'?" beside a hint that knows better
    let guess = message.find(" Did you mean ").filter(|_| code == 2552 && hint.is_some());
    let cut = advice.or(guess);
    if hint.is_none() && cut.is_none() {
        return None;
    }
    let result = new_diagnostic_from_text(
        Some(file),
        diagnostic.loc()?,
        code,
        Category::Error,
        &message[..cut.unwrap_or(message.len())],
        diagnostic.message_chain(),
        if guess.is_some() { &[] } else { diagnostic.related_information() },
        false,
        false,
    );
    Some(match hint {
        Some(hint) => {
            let line = new_diagnostic(None, None, message_of(&format!("Suggestion: {hint}")), &[]);
            result.add_message_chain(line)
        }
        None => result,
    })
}

/// One message for each text: a message is never freed, and a watcher makes the same ones again and again.
fn message_of(text: &str) -> &'static tsrs_diagnostics::Message {
    static MESSAGES: std::sync::Mutex<Option<rustc_hash::FxHashMap<String, &'static tsrs_diagnostics::Message>>> =
        std::sync::Mutex::new(None);
    let mut messages = MESSAGES.lock().unwrap_or_else(std::sync::PoisonError::into_inner);
    messages.get_or_insert_default().entry(text.to_owned()).or_insert_with(|| new_ad_hoc_message(text))
}

/// The innermost node that spans `pos..end`.
fn node_at(file: P<SourceFile>, pos: u32, end: u32) -> Option<P<Node>> {
    let mut found = file.as_node();
    loop {
        let mut inner = None;
        found.for_each_child(&mut |child| {
            // the end first: where the child's first token starts has to be looked for
            if child.end().source_offset().is_some_and(|e| e >= end)
                && node_range(child).1.pos().source_offset().is_some_and(|p| p <= pos)
            {
                inner = Some(child);
            }
            inner.is_some()
        });
        match inner {
            Some(child) => found = child,
            None => return (found.kind() != Kind::SourceFile).then_some(found),
        }
    }
}

struct Hints<'a> {
    checker: &'a mut Checker,
    options: P<CompilerOptions>,
    /// TypeScript names a member that is spelled much like the one of the error.
    has_guess: bool,
    /// The node that the error is at.
    node: P<Node>,
}

impl Hints<'_> {
    fn find(&mut self, code: i32) -> Option<String> {
        match code {
            2339 | 2550 | 2551 => self.member(),
            2307 => module_hint(self.options, self.node),
            2345 => self.argument(),
            2349 => (self.node.kind() == Kind::Identifier && self.node.text() == "Symbol")
                .then(|| "Use a string, or an empty object `{}`, as a unique key.".to_owned()),
            2362 | 2363 | 2365 => self.operator(),
            18046 => unknown_hint(self.node),
            // `import fs from "fs"`
            2591 | 2580 if self.node.kind() == Kind::StringLiteral => module_hint(self.options, self.node),
            _ => self.name(),
        }
    }

    /// A name that TypeScript could not find, or that only names a type.
    fn name(&mut self) -> Option<String> {
        if self.node.kind() != Kind::Identifier {
            return None;
        }
        let name = self.node.text();
        let parent = self.node.parent()?;
        // a type of the project's own with that name
        if let Some(symbol) = self.checker.resolve_name_exported(name, Some(self.node), SymbolFlags::Type, false)
            && symbol.declarations().iter().any(|&declaration| !source_file_of(declaration).is_declaration_file())
        {
            return None;
        }
        let member = (parent.kind() == Kind::PropertyAccessExpression && parent.expression() == Some(self.node))
            .then(|| parent.name().map(|name| name.text()))
            .flatten();
        if name == "Math"
            && let Some(member) = member.filter(|member| MATH.contains(member))
        {
            return Some(format!("Write `math.{member}`."));
        }
        let with_member = member.and_then(|member| look_up(GLOBALS, &format!("{name}.{member}")));
        if let Some(text) = with_member.or_else(|| look_up(GLOBALS, name)) {
            return Some(text.to_owned());
        }
        if name == "Math" {
            return Some("Luau's functions for numbers are in `math`.".to_owned());
        }
        if ERRORS.contains(&name) {
            return Some(if parent.kind() == Kind::NewExpression || parent.kind() == Kind::CallExpression {
                "Write `throw \"text\"`. There is no Error class in Roblox.".to_owned()
            } else {
                "There is no Error class in Roblox. What is thrown and caught is mostly a string.".to_owned()
            });
        }
        if name == "React" {
            return Some("Write `import React from \"@rbxts/react\"`.".to_owned());
        }
        if REACT_HOOKS.contains(&name) {
            return Some(format!("Write `import {{ {name} }} from \"@rbxts/react\"`."));
        }
        if self.interface_has("Services", name) {
            return Some(format!("Write `import {{ {name} }} from \"@rbxts/services\"`."));
        }
        if self.interface_has("Instances", name) {
            let tested = parent.kind() == Kind::BinaryExpression
                && parent.as_binary_expression().operator_token.kind() == Kind::InstanceOfKeyword;
            return Some(if tested {
                let value = source_text(parent.as_binary_expression().left).unwrap_or("value");
                format!("Write `{value}.IsA(\"{name}\")`.")
            } else if self.interface_has("CreatableInstances", name) {
                format!("Write `new Instance(\"{name}\")` to make one, and `value.IsA(\"{name}\")` to test for one.")
            } else {
                format!("Write `value.IsA(\"{name}\")` to test for one.")
            });
        }
        None
    }

    /// A member that a value does not have.
    fn member(&mut self) -> Option<String> {
        let access = self.node.parent().filter(|p| p.kind() == Kind::PropertyAccessExpression)?;
        let receiver = access.expression()?;
        let name = self.node.text();
        let value = source_text(receiver);
        let t = self.checker.get_type_at_location(receiver);
        let t = self.checker.get_non_nullable_type(t);
        // `workspace.Map`: `workspace` has its own hint
        if t.flags().intersects(TypeFlags::AnyOrUnknown) {
            return None;
        }
        let type_name = self.type_name(t);
        let table = if t.flags().intersects(TypeFlags::StringLike) || self.is_union_of(t, TypeFlags::StringLike) {
            STRING
        } else if t.flags().intersects(TypeFlags::NumberLike) || self.is_union_of(t, TypeFlags::NumberLike) {
            NUMBER
        } else if t.is_tuple_type() || self.checker.is_array_like_type_exported(t) {
            // a readonly array lacks what changes it, and an array all the rest
            if look_up(READONLY_ARRAY, name).is_some() { READONLY_ARRAY } else { ARRAY }
        } else {
            match type_name.as_str() {
                "Map" | "ReadonlyMap" | "WeakMap" => MAP,
                "Set" | "ReadonlySet" | "WeakSet" => SET,
                "ArrayConstructor" => ARRAY_CONSTRUCTOR,
                "ImportMeta" => {
                    return Some(
                        "`import.meta` is empty. Use `script`, the ModuleScript or Script that this file becomes."
                            .to_owned(),
                    );
                }
                "table" => TABLE,
                "string" => STRING_LIBRARY,
                _ if name == "new"
                    && !self.checker.get_signatures_of_type_exported(t, SignatureKind::Construct).is_empty() =>
                {
                    return Some(format!("Write `new {}(...)`.", value?));
                }
                _ if self.is_instance(t) => return self.instance_member(value.unwrap_or("instance"), name),
                _ if !self.checker.get_signatures_of_type_exported(t, SignatureKind::Call).is_empty() => FUNCTION,
                _ => return None,
            }
        };
        Some(look_up(table, name)?.replace("{r}", value.unwrap_or("value")))
    }

    /// A member that an Instance of this class does not have: another class has it, or it is a child.
    fn instance_member(&mut self, value: &str, name: &str) -> Option<String> {
        if let Some(text) = look_up(INSTANCE, name) {
            return Some(text.replace("{r}", value));
        }
        // "Did you mean 'Destroy'?" is right
        if self.has_guess {
            return None;
        }
        let classes = self.classes_with(name);
        if let Some(class) = classes.first() {
            return Some(format!("Test the class first: `if ({value}.IsA(\"{class}\"))`."));
        }
        let mut letters = name.chars();
        let first = letters.next()?;
        if first.is_lowercase() {
            let capital = format!("{}{}", first.to_uppercase(), letters.as_str());
            let class = *self.classes_with(&capital).first()?;
            return Some(format!(
                "Write `{value}.{capital}`, after a test of the class: `if ({value}.IsA(\"{class}\"))`."
            ));
        }
        first.is_uppercase().then(|| {
            format!(
                "A child is found by its name: `{value}.FindFirstChild(\"{name}\")`, or `{value}.WaitForChild(\"{name}\")` \
                 when it can still come."
            )
        })
    }

    /// The classes of Roblox that declare a member with this name.
    fn classes_with(&mut self, name: &str) -> Vec<&'static str> {
        let Some(instances) = self.global_interface("Instances") else { return Vec::new() };
        let mut classes = Vec::new();
        for &class in self.checker.get_properties_of_type_exported(instances) {
            let t = self.checker.get_type_of_symbol_exported(class);
            let Some(member) = self.checker.get_property_of_type_exported(t, name) else { continue };
            // the class that declares it, not each one that inherits it
            if member.parent().is_some_and(|parent| parent.name() == class.name()) {
                classes.push(class.name());
            }
        }
        classes.sort_unstable();
        // the one that is meant most
        if let Some(at) = classes.iter().position(|class| matches!(*class, "BasePart" | "GuiObject" | "Model")) {
            classes.swap(0, at);
        }
        classes
    }

    /// An operand that an operator does not take.
    fn operator(&mut self) -> Option<String> {
        let mut node = self.node;
        while node.kind() != Kind::BinaryExpression {
            node = node.parent()?;
        }
        let binary = node.as_binary_expression();
        for operand in [binary.left, binary.right()] {
            let t = self.checker.get_type_at_location(operand);
            if operand.kind() == Kind::PropertyAccessExpression
                && !self.checker.get_signatures_of_type_exported(t, SignatureKind::Call).is_empty()
            {
                return Some(format!("Call the method: `{}()`.", source_text(operand)?));
            }
        }
        let method = match binary.operator_token.kind() {
            Kind::PlusToken | Kind::PlusEqualsToken => "add",
            Kind::MinusToken | Kind::MinusEqualsToken => "sub",
            Kind::AsteriskToken | Kind::AsteriskEqualsToken => "mul",
            Kind::SlashToken | Kind::SlashEqualsToken => "div",
            _ => return None,
        };
        let (left, right) = (source_text(binary.left).unwrap_or("a"), source_text(binary.right()).unwrap_or("b"));
        // `pos += offset`: the method gives a new value, which has to go back into the variable
        let assigned = if tsrs_ast::is_assignment_operator(binary.operator_token.kind()) {
            format!("{left} = ")
        } else {
            String::new()
        };
        // `(await position()).add(offset)`
        let receiver = |operand: P<Node>, text: &str| {
            if tsrs_ast::is_left_hand_side_expression(operand) { text.to_owned() } else { format!("({text})") }
        };
        if self.has_method_for(binary.left, method, binary.right()) {
            let left = receiver(binary.left, left);
            return Some(format!("Write `{assigned}{left}.{method}({right})`."));
        }
        if method == "mul" && self.has_method_for(binary.right(), method, binary.left) {
            let right = receiver(binary.right(), right);
            return Some(format!("Write `{assigned}{right}.mul({left})`."));
        }
        [binary.left, binary.right()].into_iter().find_map(|operand| {
            let t = self.checker.get_type_at_location(operand);
            let name = self.type_name(t);
            let parts = match name.as_str() {
                "UDim" => "`Scale` and `Offset`",
                "UDim2" => "`X.Scale` and `X.Offset`",
                "NumberRange" => "`Min` and `Max`",
                _ => return None,
            };
            Some(format!("Make a new {name} from the numbers of the old one, such as {parts}."))
        })
    }

    /// The type of `receiver` has the operator as a method, and it takes a value like `operand`.
    fn has_method_for(&mut self, receiver: P<Node>, method: &str, operand: P<Node>) -> bool {
        let t = self.checker.get_type_at_location(receiver);
        if !MATH_TYPES.contains(&self.type_name(t).as_str()) {
            return false;
        }
        let Some(property) = self.checker.get_property_of_type_exported(t, method) else { return false };
        let method_type = self.checker.get_type_of_symbol_exported(property);
        let operand = self.checker.get_type_at_location(operand);
        self.checker.get_signatures_of_type_exported(method_type, SignatureKind::Call).to_vec().iter().any(
            |signature| {
                signature.parameters().first().is_some_and(|&parameter| {
                    let parameter = self.checker.get_type_of_symbol_exported(parameter);
                    self.checker.is_type_assignable_to_exported(operand, parameter)
                })
            },
        )
    }

    /// An argument of the wrong type.
    fn argument(&mut self) -> Option<String> {
        let mut call = self.node;
        while call.kind() != Kind::CallExpression {
            call = call.parent()?;
        }
        let callee = call.expression()?;
        if callee.kind() == Kind::Identifier && callee.text() == "require" {
            return Some("Write `import { name } from \"./module\"`.".to_owned());
        }
        if callee.kind() != Kind::PropertyAccessExpression {
            return None;
        }
        let receiver = self.checker.get_type_at_location(callee.expression()?);
        let argument = self.checker.get_type_at_location(self.node);
        match callee.name()?.text() {
            "sort" if self.checker.is_array_like_type_exported(receiver) => {
                let signature = *self.checker.get_signatures_of_type_exported(argument, SignatureKind::Call).first()?;
                let returned = self.checker.get_return_type_of_signature_exported(signature);
                let is_number = returned.flags().intersects(TypeFlags::NumberLike)
                    || self.is_union_of(returned, TypeFlags::NumberLike);
                is_number.then(|| {
                    let order = compared_by_difference(self.node).unwrap_or_else(|| "(a, b) => a < b".to_owned());
                    format!("Return whether `a` comes first: `{order}`.")
                })
            }
            "match" | "find" | "gsub" | "gmatch" if self.node.kind() == Kind::RegularExpressionLiteral => {
                Some("Use a Luau string pattern, such as `\"%d+\"`.".to_owned())
            }
            _ => None,
        }
    }

    /// TypeScript misses an `await` at `node`: at the promise, at the name that is read from it, or at the whole calculation.
    fn missing_await(&mut self, node: Option<P<Node>>) -> String {
        let awaited = node.and_then(|node| match node.parent() {
            Some(parent) if parent.kind() == Kind::PropertyAccessExpression && parent.name() == Some(node) => {
                Some(format!("(await {}).{}", source_text(parent.expression()?)?, node.text()))
            }
            _ if node.kind() == Kind::BinaryExpression => {
                let binary = node.as_binary_expression();
                let promise = [binary.left, binary.right()].into_iter().find(|&operand| {
                    let t = self.checker.get_type_at_location(operand);
                    self.type_name(t) == "Promise"
                });
                Some(format!("await {}", source_text(promise?)?))
            }
            _ => Some(format!("await {}", source_text(node)?)),
        });
        match awaited {
            Some(awaited) => format!("Write `{awaited}`, in an `async` function."),
            None => "Write `await` before what gives a promise, in an `async` function.".to_owned(),
        }
    }

    fn is_union_of(&self, t: P<Type>, flags: TypeFlags) -> bool {
        t.flags().intersects(TypeFlags::Union) && t.types().iter().all(|t| t.flags().intersects(flags))
    }

    fn type_name(&self, t: P<Type>) -> String {
        t.symbol().map(|symbol| symbol.name().to_owned()).unwrap_or_default()
    }

    /// Whether every value of the type is an Instance of Roblox.
    fn is_instance(&mut self, t: P<Type>) -> bool {
        ["ClassName", "FindFirstChildWhichIsA"]
            .iter()
            .all(|name| self.checker.get_property_of_type_exported(t, name).is_some())
    }

    fn global_interface(&mut self, name: &str) -> Option<P<Type>> {
        let symbol = self.checker.resolve_name_exported(name, None, SymbolFlags::Interface, false)?;
        Some(self.checker.get_declared_type_of_symbol_exported(symbol))
    }

    fn interface_has(&mut self, interface: &str, name: &str) -> bool {
        self.global_interface(interface).is_some_and(|t| self.checker.get_property_of_type_exported(t, name).is_some())
    }
}

/// `(a, b) => a.price < b.price` for `(a, b) => a.price - b.price`, which is how JavaScript sorts.
fn compared_by_difference(function: P<Node>) -> Option<String> {
    if !matches!(function.kind(), Kind::ArrowFunction | Kind::FunctionExpression) {
        return None;
    }
    let body = function.body()?;
    let mut value = match body.kind() {
        Kind::Block => match body.statements() {
            [only] if only.kind() == Kind::ReturnStatement => only.expression()?,
            _ => return None,
        },
        _ => body,
    };
    while value.kind() == Kind::ParenthesizedExpression {
        value = value.expression()?;
    }
    if value.kind() != Kind::BinaryExpression {
        return None;
    }
    let binary = value.as_binary_expression();
    if binary.operator_token.kind() != Kind::MinusToken {
        return None;
    }
    let [a, b] = function.parameters() else { return None };
    let (a, b) = (source_text(*a)?, source_text(*b)?);
    Some(format!("({a}, {b}) => {} < {}", source_text(binary.left)?, source_text(binary.right())?))
}

/// Where an import would look in the project: next to its file, or through `paths` of the tsconfig, `/`-separated.
fn project_paths(options: P<CompilerOptions>, importer: &str, name: &str) -> Vec<String> {
    if name.starts_with('.') {
        let folder = importer.rsplit_once('/').map_or("", |(folder, _)| folder);
        return vec![normalize_path(&format!("{folder}/{name}"))];
    }
    let Some(paths) = &options.paths else { return Vec::new() };
    let base = options.get_paths_base_path("");
    let mut found = Vec::new();
    for (pattern, targets) in paths.iter() {
        let pattern = try_parse_pattern(pattern);
        if !pattern.matches(name) {
            continue;
        }
        let matched = pattern.matched_text(name);
        for target in targets.iter().flatten() {
            let folder = normalize_path(&format!("{base}/{}", target.split('*').next().unwrap_or_default()));
            // `"*": ["./src/*"]` fits every package too: there has to be a folder for the first part of the name
            let first = matched.split('/').next().unwrap_or_default();
            if pattern.text != "*" || Path::new(&folder).join(first).is_dir() {
                found.push(normalize_path(&format!("{base}/{}", target.replacen('*', matched, 1))));
            }
        }
    }
    found.retain(|path| !path.contains("/node_modules/"));
    found
}

/// The file or folder that an import of the project's own files may mean.
fn project_module_hint(options: P<CompilerOptions>, importer: &str, name: &str) -> Option<String> {
    let paths = project_paths(options, importer, name);
    for path in &paths {
        // the folder that is there, and the first part that is not
        let (mut folder, mut missing) = path.rsplit_once('/')?;
        while !Path::new(folder).is_dir() {
            (folder, missing) = folder.rsplit_once('/')?;
        }
        let entries = std::fs::read_dir(folder).ok()?.flatten().map(|entry| {
            let entry = entry.file_name().to_string_lossy().into_owned();
            [".d.ts", ".tsx", ".ts"].iter().find_map(|end| entry.strip_suffix(end)).unwrap_or(&entry).to_owned()
        });
        let mut entries: Vec<String> = entries.collect();
        entries.sort_unstable();
        if entries.iter().any(|entry| entry == missing) {
            return Path::new(path)
                .is_dir()
                .then(|| "This is a folder. Import a file in it, or give it an `index.ts`.".to_owned());
        }
        if let Some(meant) = get_spelling_suggestion_for_strings(missing, entries) {
            let mut parts: Vec<&str> = name.split('/').collect();
            // (a target of `paths` can end in more than the name has)
            if let Some(part) = parts.iter().rposition(|part| *part == missing) {
                parts[part] = &meant;
                return Some(format!("Did you mean `{}`?", parts.join("/")));
            }
        }
    }
    let is_own = !name.starts_with('.') && !paths.is_empty();
    is_own.then(|| "There is no such file in the project.".to_owned())
}

/// A module that TypeScript could not find.
fn module_hint(options: P<CompilerOptions>, node: P<Node>) -> Option<String> {
    if node.kind() != Kind::StringLiteral {
        return None;
    }
    let name = node.text();
    if let Some(hint) = project_module_hint(options, source_file_of(node).file_name(), name) {
        return Some(hint);
    }
    if name.starts_with('.') || name.is_empty() {
        return None;
    }
    if name.starts_with('@') {
        let package = name.split('/').take(2).collect::<Vec<&str>>().join("/");
        let file = source_file_of(node);
        let mut folders = Path::new(file.file_name()).ancestors().skip(1);
        let is_installed = folders.any(|folder| folder.join("node_modules").join(&package).is_dir());
        return Some(if is_installed {
            "The package is installed, but has no typings at this path. Its package.json says in `types` and `exports` \
             what it has."
                .to_owned()
        } else {
            format!("Install the package: `npm install {package}`.")
        });
    }
    Some(
        "Packages of npm and Node do not run in Roblox. Use one that is made for it, such as those of @rbxts."
            .to_owned(),
    )
}

/// A value of the type `unknown`. The one of a `catch` is mostly read as an Error.
fn unknown_hint(node: P<Node>) -> Option<String> {
    let name = source_text(node)?;
    let mut scope = node.parent();
    while let Some(outer) = scope {
        if outer.kind() == Kind::CatchClause
            && outer
                .as_catch_clause()
                .variable_declaration
                .and_then(|v| v.name())
                .is_some_and(|v| source_text(v) == Some(name))
        {
            return Some(format!("What is caught is mostly a string: write `tostring({name})`."));
        }
        scope = outer.parent();
    }
    Some(format!("Test what it is first, as in `if (typeIs({name}, \"string\"))`."))
}
