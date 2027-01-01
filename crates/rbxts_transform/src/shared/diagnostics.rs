//! roblox-ts's errors and warnings (`Shared/diagnostics.ts`), as tsrs diagnostics.
//!
//! Each `DiagnosticFactory` becomes a function from the node to a `P<Diagnostic>`, with the same text. The message is
//! a leaked ad hoc message ([`new_ad_hoc_message`], code -1), made once per factory; context-dependent ones make one
//! per call. The location is the node's `getStart()` to its end, as `createDiagnosticWithLocation` reports it.
//!
//! rbxts-rs: `kleur` colours in suggestions and issue links are left out (plain text); the code is tsrs's ad hoc `-1`
//! instead of roblox-ts's `" roblox-ts"`.

use std::sync::{Mutex, OnceLock, PoisonError};

use rustc_hash::FxHashMap;

use tsrs_ast::{Diagnostic, Kind, Node, SourceFile, new_diagnostic};
use tsrs_core::{P, TextRange};
use tsrs_diagnostics::{Category, Message};

const REPO_URL: &str = "https://github.com/roblox-ts/roblox-ts";

/// An ad hoc message (code -1) with run-time text, on the heap and never freed.
///
/// rbxts-rs: tsrs 0.20's `tsrs_ast::new_ad_hoc_message` allocates the message in the current arena target, which
/// during a watch build's transform is the checker's region, given back when the program is freed. rbxts-rs's
/// messages must outlive every program: the factories below cache theirs across builds, a detached diagnostic keeps
/// its message pointer (`copy_deep`), and plugin and replayed diagnostics are told apart by their message's address
/// (`plugins::diagnostic_source`, `build::replay::source`), which must never be reused. So rbxts-rs leaks them, as
/// tsrs did before 0.20.
pub fn new_ad_hoc_message(text: &str) -> &'static Message {
    Box::leak(Box::new(Message::ad_hoc(Box::leak(text.into()))))
}

/// The names of roblox-ts's errors, by the address of their message ([`new_ad_hoc_message`]: never reused).
static NAMES: Mutex<Option<FxHashMap<usize, &'static str>>> = Mutex::new(None);

/// The message of the factory `name` with the text `lines`.
pub(crate) fn named_message(name: &'static str, lines: &[String]) -> &'static Message {
    let message = new_ad_hoc_message(&lines.join("\n"));
    let mut names = NAMES.lock().unwrap_or_else(PoisonError::into_inner);
    names.get_or_insert_default().insert(std::ptr::from_ref(message).addr(), name);
    message
}

/// roblox-ts's name of a diagnostic, such as `noForInStatement`: a code that stays the same when the text changes.
/// None for a diagnostic of another origin.
pub fn name_of(diagnostic: P<Diagnostic>) -> Option<String> {
    let names = NAMES.lock().unwrap_or_else(PoisonError::into_inner);
    let name = names.as_ref()?.get(&std::ptr::from_ref(diagnostic.message()?).addr())?;
    let mut parts = name.split('_');
    let first = parts.next()?.to_owned();
    Some(parts.fold(first, |all, part| all + &part[..1].to_uppercase() + &part[1..]))
}

pub(crate) fn suggestion(text: &str) -> String {
    format!("Suggestion: {text}")
}

fn issue(id: u32) -> String {
    format!("More information: {REPO_URL}/issues/{id}")
}

/// `node.getStart()` (trivia skipped, JSDoc not included) to `node.end`.
pub fn node_range(node: P<Node>) -> (Option<P<SourceFile>>, TextRange) {
    let file = tsrs_ast::get_source_file_of_node(node);
    let (Some(pos), Some(end)) = (node.pos().source_offset(), node.end().source_offset()) else {
        return (file, TextRange::new(0, 0));
    };
    let start = match file {
        Some(file) => tsrs_scanner::get_token_pos_of_node(node, file, false),
        None => pos,
    };
    (file, TextRange::new(start, end.max(start)))
}

/// The text of a short expression, to be part of a suggestion.
pub(crate) fn source_text(node: P<Node>) -> Option<&'static str> {
    let (file, range) = node_range(node);
    let (pos, end) = (range.pos().source_offset()?, range.end().source_offset()?);
    let text = &file?.get().text()[pos as usize..end as usize];
    (text.len() <= 40 && !text.contains(['\n', '`'])).then_some(text)
}

fn at_node(node: P<Node>, message: &'static Message, category: Category) -> P<Diagnostic> {
    let (file, range) = node_range(node);
    let diagnostic = new_diagnostic(file, range, message, &[]);
    if category != Category::Error {
        diagnostic.set_category(category);
    }
    diagnostic
}

/// A text diagnostic without a location (`createTextDiagnostic`).
pub fn text_diagnostic(message: &str, category: Category) -> P<Diagnostic> {
    let diagnostic = new_diagnostic(None, None, new_ad_hoc_message(message), &[]);
    if category != Category::Error {
        diagnostic.set_category(category);
    }
    diagnostic
}

macro_rules! factories {
    ($category:ident: $($(#[$meta:meta])* $name:ident = [$($line:expr),+ $(,)?];)*) => {
        $(
            $(#[$meta])*
            #[doc = concat!("roblox-ts's `", stringify!($category), "` diagnostic `", stringify!($name), "` at `node`.")]
            pub fn $name(node: P<Node>) -> P<Diagnostic> {
                static MESSAGE: OnceLock<&'static Message> = OnceLock::new();
                let message = MESSAGE.get_or_init(|| {
                    named_message(stringify!($name), &[$(String::from($line)),+])
                });
                at_node(node, message, Category::$category)
            }
        )*
    };
}

/// `errors`
pub mod errors {
    use super::*;

    factories!(Error:
        no_invalid_identifier = [
            "Invalid Luau identifier!",
            "This `declare`s a global with a name that no global can have in Luau.",
            suggestion("Declare the name that the global has at run time."),
        ];
        no_export_let_twice = [
            "A variable that functions assign to can only be exported under one name!",
            suggestion("Export one name, or a function that returns the variable."),
        ];
        no_reserved_class_fields = [
            "Cannot use class field reserved for compiler internal usage.",
            suggestion("Give it another name."),
        ];
        no_class_metamethods = [
            "Metamethods cannot be used in class definitions!",
            suggestion("Write a method with another name, and call it."),
        ];
        no_unknown_name_in_java_script = [
            "Cannot find this name! TypeScript does not check JavaScript files.",
            suggestion("Rename the file to `.ts`."),
        ];
        no_length_index_in_tuples = ["Cannot index member `length` in a tuple!", suggestion("Use .size() instead.")];

        // banned statements
        no_for_in_statement = [
            "for-in loop statements are not supported!",
            suggestion("Use `for (const [key, value] of pairs(object))` instead."),
        ];
        no_labeled_statement = [
            "Labels are not supported!",
            suggestion("Move the loops into a function and leave them with `return`."),
        ];
        no_debugger_statement = [
            "`debugger` is not supported!",
            suggestion("Use a breakpoint in Roblox Studio instead."),
        ];

        // banned expressions
        no_null_literal = ["`null` is not supported!", suggestion("Use `undefined` instead.")];
        no_private_identifier = [
            "Private identifiers are not supported!",
            suggestion("Use `private name` instead of `#name`."),
        ];
        no_regex = [
            "Regular expressions are not supported!",
            suggestion("Use a Luau string pattern, such as `text.match(\"%d+\")`."),
        ];
        no_big_int = [
            "BigInt literals are not supported!",
            suggestion("Use a number. It holds whole numbers up to 2^53 exactly."),
        ];

        // banned features
        no_symbol = [
            "`Symbol` does not exist in Roblox!",
            suggestion(
                "Use a string as the key. To loop over a class, give it a method that returns an array or is a \
                 generator (`*items()`), and loop over its result.",
            ),
        ];
        no_using = [
            "`using` is not supported!",
            suggestion("Use `const`, and clean up in the `finally` block of a `try` statement."),
        ];
        no_any = ["Using values of type `any` is not supported!", suggestion("Use `unknown` instead.")];
        no_var = ["`var` keyword is not supported!", suggestion("Use `let` or `const` instead.")];
        no_getter_setter = [
            "Getters and Setters are not supported!",
            suggestion("Use methods, such as `getValue()` and `setValue(value)`."),
            issue(457),
        ];
        no_auto_accessor_modifiers = [
            "Getters and Setters are not supported!",
            "The `accessor` keyword requires generating get/set accessors",
            suggestion("Remove `accessor`."),
            issue(457),
        ];
        no_equals_equals = ["operator `==` is not supported!", suggestion("Use `===` instead.")];
        no_exclamation_equals = ["operator `!=` is not supported!", suggestion("Use `!==` instead.")];
        no_enum_merging = ["Enum merging is not supported!", suggestion("Put all members into one declaration.")];
        no_namespace_merging = [
            "Namespace merging is not supported!",
            suggestion("Put everything into one declaration."),
        ];
        no_function_expression_name = [
            "Function expression names are not supported!",
            suggestion("Leave the name out, or declare the function in a statement of its own."),
        ];
        no_preceding_spread_element = [
            "Spread element must come last in a list of arguments!",
            suggestion("Put the arguments into one array: `f(...[...first, second])`."),
        ];
        no_lua_tuple_destructure_assignment_expression = [
            "A LuaTuple can only be assigned to several variables in a statement of its own!",
            suggestion("Write `[a, b] = pair();` on its own line, and use the variables after it."),
        ];
        no_export_assignment_let = ["Cannot use `export =` on a `let` variable!", suggestion("Use `const` instead.")];
        no_global_this = [
            "`globalThis` is not supported!",
            suggestion("Use `_G`, or export the value from a module."),
        ];
        no_arguments = [
            "`arguments` is not supported!",
            suggestion("Use a rest parameter: `(...args: Array<unknown>)`."),
        ];
        no_prototype = ["`prototype` is not supported!", suggestion("Declare the method in the class.")];
        no_roblox_symbol_instanceof = [
            "The `instanceof` operator can only be used on classes that are written in TypeScript!",
            suggestion("Use `typeIs(value, \"Vector3\")`, or `value.IsA(\"BasePart\")` for an Instance."),
        ];
        no_rest_spreading_of_roblox_types = [
            "Operator `...` is not allowed on Roblox types!",
            suggestion("Write out the members that you need, such as `{ X: position.X }`."),
        ];
        no_non_number_string_relation_operator = [
            "Relation operators can only be used on number or string types!",
            suggestion("Compare a number of each value, such as `a.Magnitude < b.Magnitude`."),
        ];
        no_instance_method_collisions = [
            "Static methods cannot use the same name as instance methods!",
            suggestion("Give one of them another name."),
        ];
        no_static_method_collisions = [
            "Instance methods cannot use the same name as static methods!",
            suggestion("Give one of them another name."),
        ];
        no_unary_plus = ["Unary `+` is not supported!", suggestion("Use `tonumber(x)` instead.")];
        no_non_number_unary_minus = [
            "Unary `-` is only supported for number types!",
            suggestion("Write `value.mul(-1)` for a vector."),
        ];
        no_await_for_of = [
            "`await` is not supported in for-of loops!",
            suggestion("Await each value inside the loop."),
        ];
        no_async_generator_functions = [
            "Async generator functions are not supported!",
            suggestion("Return an array of promises, or await inside a normal loop."),
        ];
        no_non_string_module_specifier = [
            "Module specifiers must be a string literal.",
            suggestion("Write the path as a string, or `require(moduleScript)` for one that is chosen at runtime."),
        ];
        no_iterable_iteration = [
            "Iterating on Iterable<T> is not supported! You must use a more specific type.",
            suggestion("Use a type such as Array<T>, Set<T>, Map<K, V> or Generator<T>."),
        ];
        no_unsupported_iteration = [
            "Cannot iterate over this type!",
            "roblox-ts needs a supported, specific iterable type to generate the correct iteration code.",
            suggestion("Use a supported type such as Array<T>, Set<T>, or Map<K, V>."),
        ];
        no_mixed_type_call = [
            "Attempted to call a function with mixed types! All definitions must either be a method or a callback.",
            suggestion("Declare all of them as methods, `name(): void`, or all as callbacks, `name: () => void`."),
        ];
        no_unstable_this_type = [
            "The generic this type can become void, changing whether a receiver is passed.",
            suggestion("Use this: void for callbacks, or constrain the receiver type to exclude void."),
        ];
        no_index_without_call = [
            "Cannot index a method without calling it!",
            suggestion("Call it, as in `a.b()`, or write `() => a.b()` to pass it on."),
        ];
        no_comment_directives = [
            "Usage of `@ts-ignore`, `@ts-expect-error`, and `@ts-nocheck` are not supported!",
            "roblox-ts needs type and symbol info to compile correctly.",
            suggestion("Consider using type assertions or `declare` statements."),
        ];

        // macro methods
        no_optional_macro_call = [
            "Macro methods can not be optionally called!",
            suggestion("Macros always exist. Use a normal call."),
        ];
        no_constructor_macro_without_new = [
            "Cannot index a constructor macro without using the `new` operator!",
            suggestion("Write `new Map()`, or pass `() => new Map()`."),
        ];
        no_macro_extends = [
            "Cannot extend from a macro class!",
            suggestion("Store an instance of the macro class in a property."),
        ];
        no_macro_union = [
            "Macro cannot be applied to a union type!",
            suggestion("Narrow the value to one type first."),
        ];
        no_macro_object_spread = [
            "Macro classes cannot be used in an object spread!",
            suggestion("Did you mean to use an array spread? `[ ...exp ]`"),
        ];
        no_var_args_macro_spread = [
            "Macros which use variadic arguments do not support spread expressions!",
            suggestion("Write the arguments one by one, or call the Luau function: `string.format(text, ...values)`."),
            issue(1149),
        ];
        no_range_macro_outside_for_of = [
            "$range() macro is only valid as an expression of a for-of loop!",
            suggestion("Write `for (const i of $range(1, 10))`."),
        ];
        no_tuple_macro_outside_return = [
            "$tuple() macro is only valid as an expression of a return statement!",
            suggestion(
                "Write `return $tuple(first, second);`, with an `if` around it to return on a condition. For a value that is kept, write an array: `[first, second]`.",
            ),
        ];

        // rbxts-rs: module syntax that roblox-ts never meets, because it compiles with `module: commonjs`
        no_import_phase = [
            "`import defer` and `import source` are not supported!",
            suggestion("Use a normal import, or `await import(\"./module\")` where the module is needed."),
        ];
        no_import_attributes = [
            "Import attributes are not supported!",
            suggestion("Remove `with { ... }`."),
        ];
        no_import_meta = [
            "`import.meta` is not supported!",
            suggestion("Use `script`, the ModuleScript or Script that this file becomes."),
        ];
        no_new_target = [
            "`new.target` is not supported!",
            suggestion("Give the constructor a parameter that says which class is made."),
        ];

        // import/export
        no_module_specifier_file = [
            "Could not find file for import. Did you forget to `npm install`?",
            suggestion("Import a Luau file by its path, with a `.d.ts` file of the same name beside it."),
        ];
        no_invalid_scope = [
            "You can only use npm scopes that are listed in your typeRoots.",
            suggestion("Add the scope's folder to `typeRoots` in your tsconfig.json: \"node_modules/@scope\"."),
        ];
        no_unscoped_module = [
            "Cannot import a module without a scope!",
            "roblox-ts does not support importing regular npm packages.",
            suggestion("Use a package that is made for Roblox, such as those of @rbxts."),
        ];
        no_non_module_import = [
            "Cannot import a script! Files that end in `.server.ts` or `.client.ts` run on their own.",
            suggestion("Move what you want to import into a file without that ending."),
        ];
        no_isolated_import = [
            "Cannot import from StarterGui, StarterPack or StarterPlayer! Roblox copies what is in them for each player.",
            suggestion("Move the file to a shared location, such as ReplicatedStorage."),
        ];
        no_server_import = [
            "Cannot import a server file from a shared or client location!",
            suggestion("Move the file you want to import to a shared location."),
        ];

        // jsx
        no_preceding_jsx_spread_element = [
            "JSX spread expression must come last in children!",
            suggestion("Put the children into one array: `{...[...first, last]}`."),
        ];
        /// rbxts-rs: an entity past U+10FFFF (`&#x110000;`), where roblox-ts (and TypeScript's own JSX emit) crash
        no_invalid_jsx_entity = [
            "JSX character entity is not a valid code point (above U+10FFFF)!",
            suggestion("Write the character itself."),
        ];

        // semantic
        expected_method_got_function = [
            "Attempted to assign a callback where a method was expected. A method gets `this` as its first argument.",
            suggestion("Write it as a method, `name() {}`, or declare the type as a callback, `name: () => void`."),
        ];
        expected_function_got_method = [
            "Attempted to assign a method where a callback was expected. A callback gets no `this`.",
            suggestion("Write it as a callback, `name: () => {}`, or declare the type as a method, `name(): void`."),
        ];

        no_lua_tuple_type_argument = [
            "This generic expects one value, but LuaTuple represents multiple returns.",
            suggestion(
                "Use an ordinary tuple type for stored data or constrain the type parameter to LuaTuple for multiple returns.",
            ),
        ];
        no_lua_tuple_callback = [
            "These signatures disagree on how a LuaTuple is passed or returned.",
            suggestion(
                "Use LuaTuple for multiple returns on both signatures, or return an ordinary tuple from a wrapper like (): [number, number] => pair().",
            ),
        ];
        no_mixed_lua_tuple_return = [
            "A function cannot return both a LuaTuple and a single value.",
            suggestion(
                "Use an ordinary tuple for stored data, e.g. [number, number] | undefined, or put the union inside LuaTuple for multiple returns.",
            ),
        ];
        no_mixed_array_index = [
            "Cannot index a value that is either an array or another object!",
            suggestion(
                "Arrays start at 1 in Luau, objects have the key as it is, so the type has to say which one it is: `(value as Array<T>)[i]`.",
            ),
        ];
        no_mixed_string_index = [
            "Cannot index a type containing both strings and other types!",
            suggestion("Narrow the value to a string or a non-string type before indexing."),
        ];
    );

    /// `noTypeOfExpression`, with what `node` (`typeof value`, mostly compared with a string) is in roblox-ts.
    pub fn no_type_of_expression(node: P<Node>) -> P<Diagnostic> {
        let value = node.expression().and_then(super::source_text).unwrap_or("value");
        let compared = node.parent().filter(|p| p.kind() == Kind::BinaryExpression).and_then(|parent| {
            let binary = parent.as_binary_expression();
            [binary.left, binary.right()].into_iter().find(|side| side.kind() == Kind::StringLiteral)
        });
        let instead = match compared.map(|literal| literal.text()) {
            Some("undefined") => format!("Compare with `undefined`: `{value} === undefined`."),
            Some("object") => format!("Use `typeIs({value}, \"table\")` instead, or `typeIs({value}, \"Instance\")`."),
            Some(name) => format!("Use `typeIs({value}, \"{name}\")` instead."),
            None => format!("Use `typeIs({value}, type)` or `typeOf({value})` instead."),
        };
        let lines = ["`typeof` operator is not supported!".to_owned(), suggestion(&instead)];
        at_node(node, named_message("no_type_of_expression", &lines), Category::Error)
    }

    /// `noLuaTupleTypeArgument` where `call` gives the several values, such as `store.GetAsync(key)` in `Promise.try(…)`.
    pub fn no_lua_tuple_type_argument_for(node: P<Node>, call: P<Node>) -> P<Diagnostic> {
        let Some(call) = super::source_text(call) else { return no_lua_tuple_type_argument(node) };
        let lines = [
            "This generic expects one value, but LuaTuple represents multiple returns.".to_owned(),
            suggestion(&format!("Take the first value, `{call}[0]`, or put all of them into a list, `[...{call}]`.")),
        ];
        at_node(node, named_message("no_lua_tuple_type_argument", &lines), Category::Error)
    }

    /// `failedSymlinkResolve`
    pub fn failed_symlink_resolve(
        node: P<Node>,
        node_modules_path: &str,
        module_filename: &str,
        virtual_path: Option<&str>,
        relative_path: &str,
    ) -> P<Diagnostic> {
        let mut lines = vec![
            "This package is outside of the project's node_modules!".to_owned(),
            format!("Types: {module_filename}"),
            format!("Expected in: {node_modules_path}"),
        ];
        if let Some(virtual_path) = virtual_path {
            lines.push(format!("Link: {virtual_path}"));
        }
        lines.push(format!("Path from node_modules: {relative_path}"));
        lines.push(suggestion("Install the package in this project, and check the `main` field of its package.json."));
        at_node(node, named_message("failed_symlink_resolve", &lines), Category::Error)
    }

    /// `noRojoData`
    pub fn no_rojo_data(node: P<Node>, path: &str, is_package: bool) -> P<Diagnostic> {
        let mut lines = vec![format!("Your Rojo project does not hold {path}, so it can't be found in the game!")];
        let scope = path.split(['/', '\\']).skip_while(|part| *part != "node_modules").nth(1);
        lines.push(suggestion(&match scope.filter(|scope| is_package && scope.starts_with('@')) {
            Some(scope) => {
                format!(
                    "Add \"{scope}\": {{ \"$path\": \"node_modules/{scope}\" }} to the \"node_modules\" folder in it."
                )
            }
            None => "Add a `$path` for this file, or for a folder around it.".to_owned(),
        }));
        at_node(node, named_message("no_rojo_data", &lines), Category::Error)
    }

    /// `noPackageImportWithoutScope`
    pub fn no_package_import_without_scope(node: P<Node>, path: &str, rbx_path: &[String]) -> P<Diagnostic> {
        let lines = [
            "Imported package Roblox path is missing an npm scope!".to_owned(),
            format!("Package path: {path}"),
            format!("Roblox path: {}", rbx_path.join(".")),
            suggestion(
                "You might need to update your \"node_modules\" in default.project.json to match:\n\"node_modules\": {\n\t\"$className\": \"Folder\",\n\t\"@rbxts\": {\n\t\t\"$path\": \"node_modules/@rbxts\"\n\t}\n}",
            ),
        ];
        at_node(node, named_message("no_package_import_without_scope", &lines), Category::Error)
    }

    /// rbxts-rs: `/** @native */` above something that is no function, which Luau's `@native` can't stand in front of.
    pub fn native_without_function(file: P<SourceFile>, place: TextRange, advice: &str) -> P<Diagnostic> {
        let message = named_message(
            "native_without_function",
            &["`@native` is for a function, and there is none right below it.".to_owned(), suggestion(advice)],
        );
        new_diagnostic(Some(file), place, message, &[])
    }
}

/// `warnings`
pub mod warnings {
    use super::*;

    factories!(Warning:
        runtime_lib_used_in_replicated_first = [
            "This statement would generate a call to the runtime library. The runtime library should not be used from ReplicatedFirst.",
        ];
    );

    /// rbxts-rs: `export … from` of a variable that its module can still assign to.
    pub fn export_let_copied(node: P<Node>, name: &str) -> P<Diagnostic> {
        let lines = vec![
            format!("`{name}` is copied when this module loads. Whoever imports it from here won't see it change."),
            suggestion(&format!(
                "Import `{name}` from the module that declares it, or export a function that returns it."
            )),
        ];
        at_node(node, named_message("export_let_copied", &lines), Category::Warning)
    }

    /// rbxts-rs: a comment that looks like a directive of Luau and isn't one that works.
    pub fn directive_ignored(file: P<SourceFile>, place: TextRange, reason: &str, advice: &str) -> P<Diagnostic> {
        let message = named_message("directive_ignored", &[reason.to_owned(), suggestion(advice)]);
        let diagnostic = new_diagnostic(Some(file), place, message, &[]);
        diagnostic.set_category(Category::Warning);
        diagnostic
    }

    /// `truthyChange`
    pub fn truthy_change(checks: &str, node: P<Node>) -> P<Diagnostic> {
        at_node(
            node,
            named_message("truthy_change", &[format!("Value will be checked against {checks}")]),
            Category::Warning,
        )
    }
}

/// rbxts-rs: a compiler bug caught while transforming a file (a failed assertion or a panic).
pub fn internal_error(node: P<Node>, message: &str) -> P<Diagnostic> {
    at_node(node, named_message("internal_error", &[format!("rbxts-rs internal error: {message}")]), Category::Error)
}

#[cfg(test)]
mod tests {
    /// An error that does not say what to write instead sends its reader to guess.
    #[test]
    fn every_error_has_a_suggestion() {
        let source = include_str!("diagnostics.rs").replace("\r\n", "\n");
        let errors = source.split("factories!(Error:").nth(1).unwrap().split("\n    );\n").next().unwrap();
        let entries: Vec<&str> = errors.split("];").filter(|entry| entry.contains(" = [")).collect();
        assert!(entries.len() > 60, "{} entries", entries.len());
        for entry in entries {
            assert!(entry.contains("suggestion("), "no suggestion:{entry}");
        }
    }
}
