-- Compiled with roblox-ts v3.0.0
-- A rest parameter that is only passed on needs no table: `f(...)`. Functions that the compiler makes can't read `...`.
local function count(...)
	local values = { ... }
	return #values
end
local Base = setmetatable({}, {
	__tostring = function()
		return "Base"
	end,
})
Base.__index = Base
function Base.new(...)
	local self = setmetatable({}, Base)
	self:constructor(...)
	return self
end
function Base:constructor(...)
	self.size = count(...)
end
function Base:add(...)
	return self.size + count(...)
end
local Derived
do
	local super = Base
	Derived = setmetatable({}, {
		__tostring = function()
			return "Derived"
		end,
		__index = super,
	})
	Derived.__index = Derived
	function Derived.new(first, ...)
		local self = setmetatable({}, Derived)
		self:constructor(first, ...)
		return self
	end
	function Derived:constructor(first, ...)
		super.constructor(self, ...)
	end
	function Derived:add(...)
		return super.add(self, ...) + 100
	end
end
local function passedOn()
	local function make(...)
		return Derived.new("a", ...)
	end
	local function wrap(callback)
		return function(...)
			return callback(...)
		end
	end
	local function maybe(...)
		return count and count(...)
	end
	return { make(1, 2).size, make(1):add(1, 2, 3), wrap(function(a, b)
		return a - b
	end)(5, 2), maybe(1, 2) }
end
-- `undefined` at the end is an argument too
local function trailing()
	local function amount(...)
		return argumentCount(...)
	end
	return { amount(1, nil), amount(nil), amount() }
end
local function kept()
	local function written(...)
		local values = { ... }
		table.insert(values, 1)
		return count(unpack(values))
	end
	local function captured(...)
		local values = { ... }
		return function()
			return count(unpack(values))
		end
	end
	local function inTry(...)
		local values = { ... }
		local _success, _result = pcall(function()
			return count(unpack(values))
		end)
		if not _success then
			return -1
		end
		return _result
	end
	local function inField(...)
		local values = { ... }
		local Holder = setmetatable({}, {
			__tostring = function()
				return "Holder"
			end,
		})
		Holder.__index = Holder
		function Holder.new()
			local self = setmetatable({}, Holder)
			self:constructor()
			return self
		end
		function Holder:constructor()
			self.size = count(unpack(values))
		end
		return Holder.new().size
	end
	local function both(...)
		local values = { ... }
		return count(unpack(values)) + #values
	end
	return { written(1), captured(1, 2)(), inTry(1), inField(1, 2, 3), both(1) }
end
-- a callback in its loop passes them on, but a function that comes later can't
local Signals = setmetatable({}, {
	__tostring = function()
		return "Signals"
	end,
})
Signals.__index = Signals
function Signals.new()
	local self = setmetatable({}, Signals)
	self:constructor()
	return self
end
function Signals:constructor()
	self.listeners = {}
end
function Signals:on(name, listener)
	local _exp = self.listeners
	local _list = self.listeners[name] or {}
	local _length = #_list
	local _array = table.move(_list, 1, _length, 1, table.create(_length + 1))
	_array[_length + 1] = listener
	_exp[name] = _array
end
function Signals:emit(name, ...)
	local _result = self.listeners[name]
	if _result then
		local _firstNew = #_result + 1
		for _k, listener in _result do
			if _k == _firstNew then
				break
			end
			listener(...)
		end
	end
end
function Signals:later(name, ...)
	local values = { ... }
	local _result = self.listeners[name]
	if _result then
		-- ▼ ReadonlyArray.map ▼
		local _newValue = table.create(#_result)
		for _k, listener in _result do
			_newValue[_k] = function()
				return listener(unpack(values))
			end
		end
		-- ▲ ReadonlyArray.map ▲
		_result = _newValue
	end
	return _result
end
function Signals:sized(name, ...)
	local values = { ... }
	local _result = self.listeners[name]
	if _result then
		local _firstNew = #_result + 1
		for _k, listener in _result do
			if _k == _firstNew then
				break
			end
			listener(#values, unpack(values))
		end
	end
end
function Signals:hidden(...)
	local values = { ... }
	local _exp = { 5 }
	-- ▼ ReadonlyArray.map ▼
	local _newValue = table.create(#_exp)
	for _k, x in _exp do
		local values = { x, x }
		_newValue[_k] = count(unpack(values))
	end
	-- ▲ ReadonlyArray.map ▲
	local _exp_1 = _newValue[1]
	local _exp_2 = { 1 }
	-- ▼ ReadonlyArray.map ▼
	local _newValue_1 = table.create(#_exp_2)
	for _k, _v in _exp_2 do
		_newValue_1[_k] = count(unpack(values))
	end
	-- ▲ ReadonlyArray.map ▲
	return _exp_1 + _newValue_1[1]
end
local function throughCallbacks()
	local signals = Signals.new()
	local seen = {}
	signals:on("a", function(...)
		table.insert(seen, argumentCount(...))
		return #seen
	end)
	signals:emit("a", 1, nil)
	local _result = signals:later("a", 1, 2, 3)
	if _result then
		local _firstNew = #_result + 1
		for _k, run in _result do
			if _k == _firstNew then
				break
			end
			run()
		end
	end
	signals:sized("a", 1)
	local _length = #seen
	local _array = table.move(seen, 1, _length, 1, table.create(_length + 1))
	_array[_length + 1] = signals:hidden(1, 2, 3)
	return _array
end
return {
	passedOn = passedOn,
	trailing = trailing,
	kept = kept,
	throughCallbacks = throughCallbacks,
	Signals = Signals,
}
