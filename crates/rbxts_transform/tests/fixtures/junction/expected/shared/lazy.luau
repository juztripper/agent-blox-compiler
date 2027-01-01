-- Compiled from src/shared/lazy.ts
local TS = require(game:GetService("ReplicatedStorage"):WaitForChild("include"):WaitForChild("RuntimeLib"))
-- A dynamic import of a linked package.
local function load()
	local greeter = TS.await(TS.Promise.new(function(resolve)
		resolve(TS.import(script, game:GetService("ReplicatedStorage"), "include", "node_modules", "@rbxts", "greeter"))
	end))
	return greeter.greet("lazy")
end
local load = TS.async(load)
return {
	load = load,
}
