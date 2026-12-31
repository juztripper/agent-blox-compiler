-- Compiled from src/shared/liveIndex.ts
local TS = require(game:GetService("ReplicatedStorage"):WaitForChild("include"):WaitForChild("RuntimeLib"))
local exports = {}
-- See liveExports.ts. JavaScript keeps a module's own exports, and those named here, over the ones of `export *`.
exports.own = "own"
local _exp = exports
_exp.own ..= "!"
exports.named = TS.import(script, game:GetService("ReplicatedStorage"), "shared", "liveStar").other
for _k, _v in TS.import(script, game:GetService("ReplicatedStorage"), "shared", "liveStar") or {} do
	if _k ~= "own" and _k ~= "named" then
		exports[_k] = _v
	end
end
local default = "default"
exports.default = default
return exports
