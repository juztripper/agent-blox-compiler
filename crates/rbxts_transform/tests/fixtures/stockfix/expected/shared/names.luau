-- Compiled with roblox-ts v3.0.0
local TS = require(game:GetService("ReplicatedStorage"):WaitForChild("include"):WaitForChild("RuntimeLib"))
-- A name that Luau reserves (`end`), can't have (`$value`, `größe`) or that hides a global of the compiled code (`type`,
-- `table`) is an error in roblox-ts. Here the variable has another name in the Luau, wherever it is declared and used.
-- Exports, properties and a class's `tostring` keep the name.
local _namesModule = TS.import(script, game:GetService("ReplicatedStorage"), "shared", "namesModule")
local _until = _namesModule.default
local bump = _namesModule.bump
local last = _namesModule["end"]
local _error = _namesModule.error
local _local = _namesModule["local"]
local _not = _namesModule["not"]
local _nil = _namesModule["repeat"]
local _table = _namesModule.table
local _type = _namesModule.type
local _script = TS.import(script, game:GetService("ReplicatedStorage"), "shared", "namesModule")
local React = TS.import(script, game:GetService("ReplicatedStorage"), "shared", "react")
local function imports()
	bump()
	return { _until(), last(), _table.new():show(), tostring(_table), _error["while"], _local, _not, _nil, _type, _script.next }
end
local function variables()
	local _end = 1
	local _value = 2
	local _gre = 3
	local _name = 4
	local _nil_1, _binding = 5, {
		self = 6,
		a = 7,
	}
	local _self = _binding.self
	local _rest = {}
	for _key, _value_1 in _binding do
		if _key ~= "self" then
			_rest[_key] = _value_1
		end
	end
	local _tostring = _rest
	local _string = `{_end}{_value}`
	local list = { _end }
	table.insert(list, _value)
	local properties = {
		["end"] = _end,
		["$value"] = _value,
		["größe"] = _gre,
		["日本"] = _name,
	}
	return { string.upper(_string), #list, properties["end"] + properties["$value"] + properties["größe"] + _name, _nil_1, _self, _tostring.a }
end
local function parameters()
	local call = function(_type_1, _end, ...)
		if _end == nil then
			_end = 3
		end
		local _repeat = { ... }
		return `{_type_1}{_end}{#_repeat}`
	end
	local pattern = function(_param, _param_1)
		local _type_1 = _param.type
		local _then = _param["end"]
		local _local_1 = _param_1[1]
		local _not_1 = _param_1[2]
		return _type_1 + _then + _local_1 + _not_1
	end
	return { call("a"), call("b", 1, 2, 3), pattern({
		type = 1,
		["end"] = 2,
	}, { 3, 4 }) }
end
-- used before they are declared, and next to names that the new one could be
local function hoisted()
	local _end_1, _type_1
	local read = function()
		return _end_1 + _type_1(2)
	end
	local _end = 10
	_end_1 = 1
	function _type_1(n)
		return if n == 0 then _end else _type_1(n - 1) + 100
	end
	local value = {
		type = {
			["end"] = { 1, 2, 3 },
		},
	}
	do
		local _type_2 = value.type
		-- ▼ ReadonlyArray.filter ▼
		local _newValue = {}
		local _length = 0
		for _, _then in _type_2["end"] do
			if _then > 1 then
				_length += 1
				_newValue[_length] = _then
			end
		end
		-- ▲ ReadonlyArray.filter ▲
		local _end_2 = _newValue
		do
			local _type = 5
			return { read(), #_end_2, #_type_2["end"], _type }
		end
	end
end
local function written()
	local seen = {}
	local see = function(a, b, c)
		-- ▼ Array.push ▼
		table.insert(seen, a)
		table.insert(seen, b)
		table.insert(seen, c)
		-- ▲ Array.push ▲
		return #seen
	end
	local _end = 1
	local _exp = _end
	_end = 5
	see(_exp, _end, _end)
	local _exp_1 = _end
	local _original = _end
	_end += 1
	see(_exp_1, _original, _end)
	local _type_1
	if _type_1 == nil then
		_type_1 = 9
	end
	local last = {
		type = 0,
	}
	_end, last.type = _type_1, _end
	local _array = table.clone(seen)
	local _length = #_array
	_array[_length + 1] = _end
	_array[_length + 2] = _type_1
	_array[_length + 3] = last.type
	return _array
end
local _repeat
do
	_repeat = setmetatable({}, {
		__tostring = function()
			return "repeat"
		end,
	})
	_repeat.__index = _repeat
	function _repeat.new(...)
		local self = setmetatable({}, _repeat)
		return self:constructor(...) or self
	end
	function _repeat:constructor(_end, _id)
		self["end"] = _end
		self["$id"] = _id
	end
	function _repeat:next()
		local _self = self
		local _then = function(_end)
			return _self["end"] + _end
		end
		return `{_then(1)}{self["$id"]}`
	end
	_repeat["nil"] = 1
end
local function classes()
	local _type_1
	do
		local super = _repeat
		_type_1 = setmetatable({}, {
			__tostring = function()
				return "type"
			end,
			__index = super,
		})
		_type_1.__index = _type_1
		function _type_1.new(...)
			local self = setmetatable({}, _type_1)
			return self:constructor(...) or self
		end
		function _type_1:constructor(...)
			super.constructor(self, ...)
		end
	end
	local _class
	do
		local _then = setmetatable({}, {
			__tostring = function()
				return "then"
			end,
		})
		_then.__index = _then
		function _then.new(...)
			local self = setmetatable({}, _then)
			return self:constructor(...) or self
		end
		function _then:constructor()
		end
		function _then:again()
			return _then.new()
		end
		_class = _then
	end
	local made = _class
	local _end = _type_1.new(1, "x")
	return { _end:next(), _repeat["nil"], tostring(_type_1), TS.instanceof(_end, _repeat), TS.instanceof(made:again(), made) }
end
local _pairs
do
	local _inverse = {}
	_pairs = setmetatable({}, {
		__index = _inverse,
	})
	_pairs["end"] = 1
	_inverse[1] = "end"
	_pairs["$b"] = 2
	_inverse[2] = "$b"
end
local _select = {}
do
	local _container = _select
	local _then = 1
	_container["then"] = _then
	_container.type = 2
	local function _end()
		_container.type += 1
		return _then + _container.type
	end
	_container["end"] = _end
	local _nil_1 = {}
	do
		local _container_1 = _nil_1
		local _or = 4
		_container_1["or"] = _or
	end
	_container["nil"] = _nil_1
end
local function containers()
	return { _pairs["end"], _pairs["$b"], _pairs[2], _select["then"], _select["end"](), _select.type, _select["nil"]["or"] }
end
local function loops()
	local read = {}
	do
		local _end = 0
		local _shouldIncrement = false
		while true do
			local _end_1 = _end
			if _shouldIncrement then
				_end_1 += 1
			else
				_shouldIncrement = true
			end
			if not (_end_1 < 3) then
				break
			end
			if _end_1 == 1 then
				_end_1 += 1
			end
			table.insert(read, function()
				return _end_1
			end)
			_end = _end_1
		end
	end
	for _i = 0, 1 do
		table.insert(read, function()
			return _i
		end)
	end
	for _, _until_1 in { 7 } do
		table.insert(read, function()
			return _until_1
		end)
	end
	for _k, _end in {
		k = 8,
	} do
		table.insert(read, function()
			return `{_k}{_end}`
		end)
	end
	for _until_1 in string.gmatch("a b", "%a") do
		table.insert(read, function()
			return _until_1
		end)
	end
	-- ▼ ReadonlyArray.map ▼
	local _newValue = table.create(#read)
	for _k, _nil_1 in read do
		_newValue[_k] = _nil_1()
	end
	-- ▲ ReadonlyArray.map ▲
	return _newValue
end
local function generated()
	local function _next(_then)
		return TS.generator(function()
			do
				local _end = 0
				local _shouldIncrement = false
				while true do
					if _shouldIncrement then
						_end += 1
					else
						_shouldIncrement = true
					end
					if not (_end < _then) then
						break
					end
					coroutine.yield(_end)
				end
			end
		end)
	end
	local list = {}
	for _result in _next(3).next do
		if _result.done then
			break
		end
		local _type_1 = _result.value
		table.insert(list, _type_1)
	end
	return list
end
local function elements()
	local _type_1 = "t"
	local _Part = function(props)
		return React.createElement("frame", {
			Name = props.type,
		})
	end
	return React.createElement(_Part, {
		type = _type_1,
	})
end
return {
	imports = imports,
	variables = variables,
	parameters = parameters,
	hoisted = hoisted,
	written = written,
	classes = classes,
	containers = containers,
	loops = loops,
	generated = generated,
	elements = elements,
}
