//! `Project/functions/copyInclude.ts` and `getIncludeFiles.ts`: the runtime library files (`RuntimeLib`, `Promise`
//! and anything else in roblox-ts's `include` folder) copied into the project's include folder (`includePath`,
//! `<project>/include` by default, `-i` / `--includePath` or the tsconfig's `rbxts.includePath`).
//!
//! **When** (`copyInclude`): unless `noInclude` is set, the project type is `package`, or no type is set and the
//! project is a package (a scoped package.json name). A model or a game without a Rojo file gets the copy too, as in
//! roblox-ts; the build then fails on its own Rojo checks (rbxts-rs: before anything is written, see below).
//!
//! **What** (`getIncludeFiles`): every file under the include source, at the same relative path under the include
//! folder; with `luau: false` a `.luau` file is written as `.lua`. Before a file is written, the output with the
//! other extension is deleted, so Rojo never sees two competing instances after an option change or a move from a
//! roblox-ts release that writes `.lua`.
//!
//! **Where the files come from.** The compiler embeds them (`crates/rbxts_transform/include`, those of the roblox-ts
//! version this port follows, under roblox-ts's MIT licence, `include/LICENSE`), because the Luau it writes calls what
//! they hold. A `node_modules/roblox-ts` near the project never counts: another package may have brought an older one,
//! whose `TS.try` swallows errors.
//!
//! rbxts-rs: differences from roblox-ts, all writing less:
//! - the copy is part of the commit (docs/design.md, "Rebuilds", after the Luau, before plugin artifacts), so it
//!   happens only when the build succeeds; roblox-ts copies before compiling, also when the build then fails;
//! - a file is written only when its bytes differ (roblox-ts copies every file on every build), through a temporary
//!   file renamed into place;
//! - with an outDir override (parity runs, the harness) the include folder is moved under the override when it lies
//!   in the configured outDir, and not written at all otherwise: an override must never write into the project.

use std::path::Path;

use rbxts_project::setup::is_path_descendant_of;
use rbxts_project::{ProjectOptions, ProjectServices, ProjectType, nodepath};

use crate::build::outputs::{Stamp, content_hash};
use crate::plugins::lifecycle::{remove_file, write_if_changed_timed};

const LUA_EXT: &str = ".lua";
const LUAU_EXT: &str = ".luau";

/// The include files rbxts-rs embeds: (path relative to the include folder, bytes).
pub const EMBEDDED_INCLUDE: &[(&str, &[u8])] = &[
    ("Promise.luau", include_bytes!("../../include/Promise.luau")),
    ("RuntimeLib.luau", include_bytes!("../../include/RuntimeLib.luau")),
];

/// One runtime file to copy.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct IncludeFile {
    /// Where it is copied to.
    pub output: String,
    /// Its bytes.
    pub bytes: &'static [u8],
}

/// The include copy of a build.
#[derive(Debug)]
pub struct IncludeCopy {
    /// The files.
    pub files: Vec<IncludeFile>,
    luau: bool,
}

/// The output name of an include file: with `luau: false`, `.luau` becomes `.lua`.
fn output_name(relative: &str, luau: bool) -> String {
    match relative.strip_suffix(LUAU_EXT) {
        Some(stem) if !luau => format!("{stem}{LUA_EXT}"),
        _ => relative.to_owned(),
    }
}

impl IncludeCopy {
    /// `getIncludeFiles`: every runtime file with its output under `include_path`.
    fn new(include_path: &str, luau: bool) -> IncludeCopy {
        let file = |&(relative, bytes): &(&str, &'static [u8])| IncludeFile {
            output: nodepath::join(&[include_path, &output_name(relative, luau)]),
            bytes,
        };
        IncludeCopy { files: EMBEDDED_INCLUDE.iter().map(file).collect(), luau }
    }
}

/// `copyInclude`'s condition: the project gets the runtime files.
pub fn wants_include(options: &ProjectOptions, is_package: bool) -> bool {
    !options.no_include
        && options.project_type != Some(ProjectType::Package)
        && !(options.project_type.is_none() && is_package)
}

/// The include folder a build writes: the project's, or under the outDir override when the include folder lies in
/// the configured outDir. None when an override leaves it outside (the project is never written).
pub fn include_target(include_path: &str, out_dir: &str, out_dir_override: Option<&str>) -> Option<String> {
    match out_dir_override {
        None => Some(include_path.to_owned()),
        Some(dir) if is_path_descendant_of(include_path, out_dir) => {
            Some(nodepath::join(&[dir, &nodepath::relative(out_dir, include_path)]))
        }
        Some(_) => None,
    }
}

/// The include folder of a build with this outDir override: [`include_target`], or the project's own when the
/// override leaves it out (nothing is written there then). The clean keeps it whole.
pub fn effective_include_path(services: &ProjectServices, out_dir_override: Option<&str>) -> String {
    let include_path = nodepath::resolve(&[&services.data.options.include_path]);
    include_target(&include_path, &services.path_translator.out_dir, out_dir_override).unwrap_or(include_path)
}

/// The include copy of this build, or None when the project gets none.
pub fn prepare_copy_include(services: &ProjectServices, out_dir_override: Option<&str>) -> Option<IncludeCopy> {
    let options = &services.data.options;
    let include_path = include_target(&options.include_path, &services.path_translator.out_dir, out_dir_override)?;
    wants_include(options, services.data.is_package).then(|| IncludeCopy::new(&include_path, options.luau))
}

/// The include copy of a project that is built by none of its own (a solution config of one deployment, whose
/// referenced projects use its include folder), or None when it gets none.
pub fn prepare_copy_include_of(data: &rbxts_project::ProjectData) -> Option<IncludeCopy> {
    wants_include(&data.options, data.is_package)
        .then(|| IncludeCopy::new(&data.options.include_path, data.options.luau))
}

impl IncludeCopy {
    /// Writes the files whose bytes differ, each after deleting its output's alternate extension (`.lua` beside a
    /// `.luau` output, or the reverse). Returns the files written.
    pub fn commit(&self) -> Result<Vec<String>, String> {
        Ok(self.commit_stamped()?.into_iter().filter(|(_, written, _)| *written).map(|(path, _, _)| path).collect())
    }

    /// [`IncludeCopy::commit`], returning every output with whether it was written and the stamp of the bytes it
    /// holds now, made from the bytes copied (a watcher restores an include file edited by hand as any other output).
    pub fn commit_stamped(&self) -> Result<Vec<(String, bool, Stamp)>, String> {
        let mut done = Vec::with_capacity(self.files.len());
        for file in &self.files {
            // Rojo must not see both extensions as competing instances
            let (extension, alternate) = if self.luau { (LUAU_EXT, LUA_EXT) } else { (LUA_EXT, LUAU_EXT) };
            if let Some(stem) = file.output.strip_suffix(extension) {
                let alternate = format!("{stem}{alternate}");
                remove_file(Path::new(&alternate)).map_err(|e| format!("could not delete {alternate}: {e}"))?;
            }
            let (written, modified) = write_if_changed_timed(Path::new(&file.output), file.bytes)
                .map_err(|e| format!("could not write {}: {e}", file.output))?;
            let stamp = Stamp { size: file.bytes.len() as u64, hash: content_hash(file.bytes), modified };
            done.push((file.output.clone(), written, stamp));
        }
        Ok(done)
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn temp(name: &str) -> std::path::PathBuf {
        let dir = std::env::temp_dir().join(format!("rbxts-rs-include-{name}-{}", std::process::id()));
        let _ = std::fs::remove_dir_all(&dir);
        std::fs::create_dir_all(&dir).unwrap();
        dir
    }

    fn s(path: &Path) -> String {
        path.to_string_lossy().into_owned()
    }

    #[test]
    fn conditions() {
        let mut options = ProjectOptions::default();
        assert!(wants_include(&options, false));
        assert!(!wants_include(&options, true), "an inferred package");
        options.project_type = Some(ProjectType::Game);
        assert!(wants_include(&options, true), "an explicit type wins over package.json");
        options.project_type = Some(ProjectType::Model);
        assert!(wants_include(&options, false));
        options.project_type = Some(ProjectType::Package);
        assert!(!wants_include(&options, false));
        options.project_type = None;
        options.no_include = true;
        assert!(!wants_include(&options, false));
    }

    #[test]
    fn targets_under_an_override() {
        let out = nodepath::resolve(&["E:/p/out"]);
        let include = nodepath::resolve(&["E:/p/include"]);
        assert_eq!(include_target(&include, &out, None), Some(include.clone()));
        assert_eq!(include_target(&include, &out, Some("E:/x")), None, "never into the project");
        let inside = nodepath::resolve(&["E:/p/out/include"]);
        assert_eq!(include_target(&inside, &out, Some("E:/x")), Some(nodepath::join(&["E:/x", "include"])));
        assert_eq!(include_target(&out, &out, Some("E:/x")), Some(nodepath::join(&["E:/x", ""])));
    }

    #[test]
    fn commit_removes_the_alternate_and_writes_only_changes() {
        let root = temp("commit");
        let include = root.join("include");
        std::fs::create_dir_all(&include).unwrap();
        std::fs::write(include.join("RuntimeLib.lua"), "old").unwrap();
        std::fs::write(include.join("Other.lua"), "kept").unwrap();
        let copy = IncludeCopy::new(&s(&include), true);
        assert_eq!(copy.commit().unwrap().len(), 2);
        assert!(!include.join("RuntimeLib.lua").exists());
        assert!(include.join("Other.lua").exists(), "files of others are kept");
        assert_eq!(std::fs::read(include.join("RuntimeLib.luau")).unwrap(), EMBEDDED_INCLUDE[1].1);
        assert!(copy.commit().unwrap().is_empty(), "unchanged files are not written");

        // back to `.lua`: the `.luau` files go
        let copy = IncludeCopy::new(&s(&include), false);
        assert_eq!(copy.commit().unwrap().len(), 2);
        assert!(include.join("RuntimeLib.lua").exists() && !include.join("RuntimeLib.luau").exists());
        let _ = std::fs::remove_dir_all(&root);
    }
}
