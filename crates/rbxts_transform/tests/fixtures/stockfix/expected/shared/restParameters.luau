-- Compiled with roblox-ts v3.0.0
local TS = require(game:GetService("ReplicatedStorage"):WaitForChild("include"):WaitForChild("RuntimeLib"))
-- A rest parameter that is only passed on needs no table: `f(...)`. Functions that the compiler makes can't read `...`.
local count = function(...)
	local values = { ... }
	return #values
end
local Base
do
	Base = setmetatable({}, {
		__tostring = function()
			return "Base"
		end,
	})
	Base.__index = Base
	function Base.new(...)
		local self = setmetatable({}, Base)
		return self:constructor(...) or self
	end
	function Base:constructor(...)
		self.size = count(...)
	end
	function Base:add(...)
		return self.size + count(...)
	end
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
	function Derived.new(...)
		local self = setmetatable({}, Derived)
		return self:constructor(...) or self
	end
	function Derived:constructor(first, ...)
		super.constructor(self, ...)
	end
	function Derived:add(...)
		return super.add(self, ...) + 100
	end
end
local function passedOn()
	local make = function(...)
		return Derived.new("a", ...)
	end
	local wrap = function(callback)
		return function(...)
			return callback(...)
		end
	end
	local maybe = function(...)
		return count and count(...)
	end
	return { make(1, 2).size, make(1):add(1, 2, 3), wrap(function(a, b)
		return a - b
	end)(5, 2), maybe(1, 2) }
end
-- `undefined` at the end is an argument too
local function trailing()
	local amount = function(...)
		return argumentCount(...)
	end
	return { amount(1, nil), amount(nil), amount() }
end
local function kept()
	local written = function(...)
		local values = { ... }
		table.insert(values, 1)
		return count(unpack(values))
	end
	local captured = function(...)
		local values = { ... }
		return function()
			return count(unpack(values))
		end
	end
	local inTry = function(...)
		local values = { ... }
		local _exitType, _returns = TS.try(function()
			return TS.TRY_RETURN, table.pack(count(unpack(values)))
		end, function()
			return TS.TRY_RETURN, table.pack(-1)
		end)
		if _exitType then
			return unpack(_returns, 1, _returns.n)
		end
	end
	local inField = function(...)
		local values = { ... }
		local Holder
		do
			Holder = setmetatable({}, {
				__tostring = function()
					return "Holder"
				end,
			})
			Holder.__index = Holder
			function Holder.new(...)
				local self = setmetatable({}, Holder)
				return self:constructor(...) or self
			end
			function Holder:constructor()
				self.size = count(unpack(values))
			end
		end
		return Holder.new().size
	end
	local both = function(...)
		local values = { ... }
		return count(unpack(values)) + #values
	end
	return { written(1), captured(1, 2)(), inTry(1), inField(1, 2, 3), both(1) }
end
return {
	passedOn = passedOn,
	trailing = trailing,
	kept = kept,
}
