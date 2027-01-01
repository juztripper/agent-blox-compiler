-- Compiled from src/server/main.server.ts
local TS = require(game:GetService("ReplicatedStorage"):WaitForChild("include"):WaitForChild("RuntimeLib"))
local data = TS.import(script, game:GetService("ReplicatedStorage"), "shared", "data")
local first = TS.import(script, game:GetService("ReplicatedStorage"), "shared", "a").first
print(data.name, first)
