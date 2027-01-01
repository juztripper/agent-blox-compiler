-- Compiled from src/shared/liveModule.ts
local exports = {}
-- See liveExports.ts.
exports.count = 0
exports.step = 1
exports.step = 2
function exports.read()
	return "first"
end
exports.default = "a"
local function change()
	local _exp = exports
	_exp.count += exports.step
	exports.default = "b"
	function exports.read()
		return "second"
	end
end
exports.alsoEarly = 1
local _exp = exports
_exp.alsoEarly += 1
-- roblox-ts makes locals of these, and exports nothing
local _binding = { 3 }
exports.lives = _binding[1]
local _binding_1 = { pcall(function()
	return 7
end) }
exports.loadedAll = _binding_1[1]
exports.level = _binding_1[2]
local function lose()
	exports.lives -= 1
	exports.level = 8
end
exports.change = change
exports.lose = lose
exports.early = exports.alsoEarly
return exports
