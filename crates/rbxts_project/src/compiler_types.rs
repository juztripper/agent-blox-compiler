//! `@rbxts/compiler-types` for TypeScript 7.
//!
//! TypeScript 7 only accepts iterables with three type parameters. With the one-parameter `Iterable<T>` of the published
//! package, no loop or spread over anything but an array type-checks. rbxts-rs adds the other two when it reads the
//! file, so projects need no patched package.
//!
//! It also needs the global types of `import.meta`, import attributes and `import source`. Without them, code that uses
//! one is only reported as `Cannot find global type 'ImportMeta'`, without a file. With them the transform finds the
//! code, and says what to write instead.

/// The file with the iterables, in the package.
const FILE: &str = "/types/Iterable.d.ts";

const MODULE_TYPES: &str = "
interface ImportMeta {}
interface ImportAttributes { [key: string]: string }
interface ImportCallOptions { with?: ImportAttributes }
interface AbstractModuleSource {}
";

/// `text`, the content of the file at `path`, with what TypeScript 7 needs when it is the package's file of iterables.
/// What the package has already stays as it is.
pub(crate) fn for_typescript_7(path: &str, mut text: String) -> String {
    let Some(package) = path.strip_suffix(FILE) else { return text };
    if !is_compiler_types(package) {
        return text;
    }
    if text.contains("interface Iterable<T> {") {
        for name in ["Iterable", "IterableIterator", "AsyncIterable", "AsyncIterableIterator"] {
            text = text
                .replace(&format!("interface {name}<T>"), &format!("interface {name}<T, TReturn = any, TNext = any>"));
        }
        // what they extend and return: `Iterator<T>`, `AsyncIterator<T>` and the two iterable iterators
        text = text.replace("Iterator<T>", "Iterator<T, TReturn, TNext>");
    }
    text + MODULE_TYPES
}

/// Whether the package in the folder `package` is `@rbxts/compiler-types`, or a fork with another scope. By its
/// package.json when it is in another folder, as one that a workspace links is.
fn is_compiler_types(package: &str) -> bool {
    package.ends_with("/@rbxts/compiler-types")
        || std::fs::read_to_string(format!("{package}/package.json"))
            .ok()
            .and_then(|text| serde_json::from_str::<serde_json::Value>(&text).ok())
            .and_then(|json| json.get("name")?.as_str().map(|name| name.ends_with("/compiler-types")))
            .unwrap_or(false)
}

#[cfg(test)]
mod tests {
    use super::*;

    const PUBLISHED: &str = "interface Iterable<T> {\n\t[Symbol.iterator](): Iterator<T>;\n}\n
interface AsyncIterableIterator<T> extends AsyncIterator<T> {\n\t[Symbol.asyncIterator](): AsyncIterableIterator<T>;\n}\n
interface IterableFunction<T> extends Iterable<T> {\n\t(): T;\n}\n";
    const PATCHED: &str = "interface Iterable<T, TReturn = any, TNext = any> {\n\t[Symbol.iterator](): Iterator<T, TReturn, TNext>;\n}\n
interface AsyncIterableIterator<T, TReturn = any, TNext = any> extends AsyncIterator<T, TReturn, TNext> {\n\t[Symbol.asyncIterator](): AsyncIterableIterator<T, TReturn, TNext>;\n}\n
interface IterableFunction<T> extends Iterable<T> {\n\t(): T;\n}\n";

    #[test]
    fn adds_the_parameters_once() {
        let path = "/game/node_modules/@rbxts/compiler-types/types/Iterable.d.ts";
        let expected = format!("{PATCHED}{MODULE_TYPES}");
        assert_eq!(for_typescript_7(path, PUBLISHED.to_owned()), expected);
        assert_eq!(for_typescript_7(path, PATCHED.to_owned()), expected);
    }

    #[test]
    fn leaves_other_files_alone() {
        assert_eq!(for_typescript_7("/game/src/types/Iterable.d.ts", PUBLISHED.to_owned()), PUBLISHED);
    }

    #[test]
    fn a_linked_package_is_known_by_its_name() {
        let dir = std::env::temp_dir().join(format!("rbxts-compiler-types-{}", std::process::id()));
        std::fs::create_dir_all(&dir).unwrap();
        std::fs::write(dir.join("package.json"), "{ \"name\": \"@me/compiler-types\" }").unwrap();
        let path = format!("{}/types/Iterable.d.ts", dir.display()).replace('\\', "/");
        assert!(for_typescript_7(&path, PUBLISHED.to_owned()).starts_with(PATCHED));
        std::fs::remove_dir_all(&dir).unwrap();
    }
}
