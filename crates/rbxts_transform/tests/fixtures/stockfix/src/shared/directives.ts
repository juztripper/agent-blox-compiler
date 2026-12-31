// Licence of the game.

//!native
// Luau ignores a directive below the first code, and roblox-ts puts `local TS` above all of these but a leading one.
import React from "./react";
//!optimize 2
const enum Erased {
	A,
}
//!nolint LocalShadow

export const element = React.createElement("frame", { A: Erased.A });
//!strict
