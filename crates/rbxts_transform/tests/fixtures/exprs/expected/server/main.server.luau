-- Compiled from src/server/main.server.ts
local TS = require(game:GetService("ReplicatedStorage"):WaitForChild("include"):WaitForChild("RuntimeLib"))
-- A server script using the fixture modules.
local plain = TS.import(script, game:GetService("ReplicatedStorage"), "shared", "conditional").plain
local counter = TS.import(script, game:GetService("ReplicatedStorage"), "shared", "generators").counter
print(plain(true, 1, 2), counter(1))
