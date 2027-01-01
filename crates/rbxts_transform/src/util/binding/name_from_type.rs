//! rbxts-rs: what a pattern takes apart is called after its type: `_item` for `{ id, count }: Item`.

use tsrs_ast::{Node, Symbol};
use tsrs_checker::{Type, TypeFlags};
use tsrs_core::P;

use crate::classes::transform_state::TransformState;

/// Whether the types of roblox-ts itself declare the symbol: `Array`, `Map` or `Partial` says nothing about the value.
fn is_built_in(symbol: P<Symbol>) -> bool {
    symbol.declarations().iter().any(|&declaration| {
        tsrs_ast::get_source_file_of_node(declaration)
            .is_some_and(|file| file.get().file_name().contains("/compiler-types/"))
    })
}

fn name_of_type(t: P<Type>) -> Option<&'static str> {
    // `T extends Item` has the name `T`
    if !t.flags().intersects(TypeFlags::Object | TypeFlags::UnionOrIntersection) {
        return None;
    }
    let Some(alias) = t.alias() else {
        return t.symbol().filter(|&symbol| !is_built_in(symbol)).map(|symbol| symbol.name());
    };
    let symbol = alias.symbol()?;
    if !is_built_in(symbol) {
        return Some(symbol.name());
    }
    // `Readonly<Item>`
    alias.type_arguments().first().and_then(|&argument| name_of_type(argument))
}

/// `Item` as `item`, `UIProps` as `uiProps`, `NPC` as `npc`.
fn lower_first_word(name: &str) -> String {
    let capitals = name.bytes().take_while(u8::is_ascii_uppercase).count();
    let first_word = if capitals > 1 && capitals < name.len() { capitals - 1 } else { capitals };
    name[..first_word].to_ascii_lowercase() + &name[first_word..]
}

/// The name of the temporary that holds what `pattern` takes apart, or `otherwise` if its type has no name.
pub fn name_from_type(state: &mut TransformState<'_>, pattern: P<Node>, otherwise: &'static str) -> String {
    let t = state.get_type(pattern);
    let t = state.checker.get_non_nullable_type(t);
    // `__type`, `default` and the names of files are none
    let is_name = |name: &&str| {
        name.len() <= 40 && !name.starts_with("__") && *name != "default" && rbxts_luau::is_valid_identifier(name)
    };
    name_of_type(t).filter(is_name).map_or_else(|| otherwise.to_owned(), lower_first_word)
}

#[cfg(test)]
mod tests {
    use super::lower_first_word;

    #[test]
    fn the_first_word_is_in_small_letters() {
        for (name, expected) in
            [("Item", "item"), ("ShopProps", "shopProps"), ("UIProps", "uiProps"), ("NPC", "npc"), ("item", "item")]
        {
            assert_eq!(lower_first_word(name), expected);
        }
    }
}
