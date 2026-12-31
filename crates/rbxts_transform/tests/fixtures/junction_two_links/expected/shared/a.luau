-- Compiled from src/shared/a.ts
local TS = require(game:GetService("ReplicatedStorage"):WaitForChild("include"):WaitForChild("RuntimeLib"))
-- Two links to one package (tests/fixtures.rs, `junction_two_links`): each import goes through the link
-- that it names.
local greet = TS.import(script, game:GetService("ReplicatedStorage"), "include", "node_modules", "@rbxts", "zeta").greet
local g2 = TS.import(script, game:GetService("ReplicatedStorage"), "include", "node_modules", "@rbxts", "alpha").greet
local x = greet("z") .. g2("a")
return {
	x = x,
}
