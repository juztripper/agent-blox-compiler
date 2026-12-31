-- Compiled with roblox-ts v3.0.0
local exports = {}
-- See names.tsx, which imports these.
local _type = 1
local function _end()
	return _type + 1
end
local _table
do
	_table = setmetatable({}, {
		__tostring = function()
			return "table"
		end,
	})
	_table.__index = _table
	function _table.new(...)
		local self = setmetatable({}, _table)
		return self:constructor(...) or self
	end
	function _table:constructor()
	end
	function _table:show()
		return "table's"
	end
end
local _error
do
	local _inverse = {}
	_error = setmetatable({}, {
		__index = _inverse,
	})
	_error["while"] = 4
	_inverse[4] = "while"
end
exports.next = 5
local bump = function()
	exports.next += 1
end
local _nil = 6
local _binding = {
	["local"] = 7,
	["or"] = { 8 },
}
local _local = _binding["local"]
local _binding_1 = _binding["or"]
local _not = _binding_1[1]
local function _until()
	return _end() + 1
end
exports["end"] = _end
exports.default = _until
exports.type = _type
exports.table = _table
exports.error = _error
exports.bump = bump
exports["repeat"] = _nil
exports["local"] = _local
exports["not"] = _not
return exports
