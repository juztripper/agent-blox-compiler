// Licence of the game.

//!native
// Luau ignores a directive below the first code, and roblox-ts puts `local TS` above all of these but a leading one.
const enum Erased {
	A,
}
//!optimize 2
import React from "./react";

export const element = React.createElement("frame", { A: Erased.A });
