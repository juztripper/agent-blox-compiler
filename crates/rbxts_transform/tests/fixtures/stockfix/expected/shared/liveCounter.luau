-- Compiled with roblox-ts v3.0.0
local exports = {}
-- See functionOrder.ts.
exports.counted = 0
local function addOne()
	local _exp = exports
	_exp.counted += 1
end
exports.addOne = addOne
return exports
