//! roblox-ts's errors and warnings (`Shared/diagnostics.ts`), as tsrs diagnostics.
//!
//! Each `DiagnosticFactory` becomes a function from the node to a `P<Diagnostic>`, with the same text. The message is
//! a leaked ad hoc message ([`new_ad_hoc_message`], code -1), made once per factory; context-dependent ones make one
//! per call. The location is the node's `getStart()` to its end, as `createDiagnosticWithLocation` reports it.
//!
//! rbxts-rs: `kleur` colours in suggestions and issue links are left out (plain text); the code is tsrs's ad hoc `-1`
//! instead of roblox-ts's `" roblox-ts"`.

use std::sync::OnceLock;

use tsrs_ast::{Diagnostic, Node, SourceFile, new_diagnostic};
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
                    let lines: Vec<String> = vec![$(String::from($line)),+];
                    new_ad_hoc_message(&lines.join("\n"))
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
        no_reserved_class_fields = ["Cannot use class field reserved for compiler internal usage."];
        no_class_metamethods = ["Metamethods cannot be used in class definitions!"];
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
        no_type_of_expression = [
            "`typeof` operator is not supported!",
            suggestion("Use `typeIs(value, type)` or `typeOf(value)` instead."),
        ];
        no_regex = [
            "Regular expressions are not supported!",
            suggestion("Use a Luau string pattern, such as `text.match(\"%d+\")`."),
        ];
        no_big_int = [
            "BigInt literals are not supported!",
            suggestion("Use a number. It holds whole numbers up to 2^53 exactly."),
        ];

        no_new_target = [
            "`new.target` is not supported!",
            suggestion("Give the constructor a parameter for what the subclass decides."),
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
        no_non_number_string_relation_operator = ["Relation operators can only be used on number or string types!"];
        no_instance_method_collisions = ["Static methods cannot use the same name as instance methods!"];
        no_static_method_collisions = ["Instance methods cannot use the same name as static methods!"];
        no_unary_plus = ["Unary `+` is not supported!", suggestion("Use `tonumber(x)` instead.")];
        no_non_number_unary_minus = ["Unary `-` is only supported for number types!"];
        no_await_for_of = [
            "`await` is not supported in for-of loops!",
            suggestion("Await each value inside the loop."),
        ];
        no_async_generator_functions = ["Async generator functions are not supported!"];
        no_non_string_module_specifier = ["Module specifiers must be a string literal."];
        no_iterable_iteration = ["Iterating on Iterable<T> is not supported! You must use a more specific type."];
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
            suggestion("Use the form `() => a.b()` instead of `a.b`."),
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
        no_constructor_macro_without_new = ["Cannot index a constructor macro without using the `new` operator!"];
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
            issue(1149),
        ];
        no_range_macro_outside_for_of = ["$range() macro is only valid as an expression of a for-of loop!"];
        no_tuple_macro_outside_return = ["$tuple() macro is only valid as an expression of a return statement!"];

        // import/export
        no_module_specifier_file = ["Could not find file for import. Did you forget to `npm install`?"];
        no_invalid_scope = [
            "You can only use npm scopes that are listed in your typeRoots.",
            suggestion("Add the scope's folder to `typeRoots` in your tsconfig.json: \"node_modules/@scope\"."),
        ];
        no_unscoped_module = [
            "Cannot import a module without a scope!",
            "roblox-ts does not support importing regular npm packages.",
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
        no_preceding_jsx_spread_element = ["JSX spread expression must come last in children!"];
        /// rbxts-rs: an entity past U+10FFFF (`&#x110000;`), where roblox-ts (and TypeScript's own JSX emit) crash
        no_invalid_jsx_entity = ["JSX character entity is not a valid code point (above U+10FFFF)!"];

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
        no_mixed_string_index = [
            "Cannot index a type containing both strings and other types!",
            suggestion("Narrow the value to a string or a non-string type before indexing."),
        ];
    );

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
        at_node(node, new_ad_hoc_message(&lines.join("\n")), Category::Error)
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
        at_node(node, new_ad_hoc_message(&lines.join("\n")), Category::Error)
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
        at_node(node, new_ad_hoc_message(&lines.join("\n")), Category::Error)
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
        let lines = [
            format!("`{name}` is copied when this module loads. Whoever imports it from here won't see it change."),
            suggestion(&format!(
                "Import `{name}` from the module that declares it, or export a function that returns it."
            )),
        ];
        at_node(node, new_ad_hoc_message(&lines.join("\n")), Category::Warning)
    }

    /// rbxts-rs: a comment that looks like a directive of Luau and isn't one that works.
    pub fn directive_ignored(file: P<SourceFile>, place: TextRange, reason: &str, advice: &str) -> P<Diagnostic> {
        let message = new_ad_hoc_message(&format!("{reason}\n{}", suggestion(advice)));
        let diagnostic = new_diagnostic(Some(file), place, message, &[]);
        diagnostic.set_category(Category::Warning);
        diagnostic
    }

    /// `truthyChange`
    pub fn truthy_change(checks: &str, node: P<Node>) -> P<Diagnostic> {
        at_node(node, new_ad_hoc_message(&format!("Value will be checked against {checks}")), Category::Warning)
    }
}

/// rbxts-rs: a compiler bug caught while transforming a file (a failed assertion or a panic).
pub fn internal_error(node: P<Node>, message: &str) -> P<Diagnostic> {
    at_node(node, new_ad_hoc_message(&format!("rbxts-rs internal error: {message}")), Category::Error)
}
