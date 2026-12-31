-- Compiled with roblox-ts v3.0.0
local exports = {}
-- See liveExports.ts.
exports.count = 0
exports.step = 1
exports.step = 2
exports.read = function()
	return "first"
end
exports.default = "a"
local function change()
	local _exp = exports
	_exp.count += exports.step
	exports.default = "b"
	exports.read = function()
		return "second"
	end
end
exports.alsoEarly = 1
local _exp = exports
_exp.alsoEarly += 1
exports.change = change
exports.early = exports.alsoEarly
return exports
