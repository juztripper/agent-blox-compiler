-- Compiled with roblox-ts v3.0.0
local TS = require(game:GetService("ReplicatedStorage"):WaitForChild("include"):WaitForChild("RuntimeLib"))
-- A `function` in an object takes a `self`: its declaration has to say so to the projects that import it.
local adder = {
	base = 1,
	add = function(self, n)
		return self.base + n
	end,
	arrow = function(n)
		return n + 1
	end,
	method = function(self, n)
		return n + 2
	end,
	free = function(n)
		return n + 3
	end,
	nested = {
		first = function(self, value, ...)
			local rest = { ... }
			local _condition = rest[1]
			if _condition == nil then
				_condition = value
			end
			return _condition
		end,
	},
}
local function makeAdder(base)
	return {
		base = base,
		add = function(self, n)
			return self.base + n
		end,
	}
end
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
		self.adder = {
			base = 2,
			add = function(self, n)
				return self.base + n
			end,
		}
		self.plain = function(n)
			return n
		end
	end
end
-- the ways that the type of such an object is written into a declaration
local add = {
	add = function(self, n)
		return n + 1
	end,
}
local list = { add }
local constant = {
	frozen = function(self, n)
		return n
	end,
}
local readonlyList = { {
	add = function(self, n)
		return n
	end,
} }
local byName = {
	add = {
		add = function(self, n)
			return n
		end,
	},
}
local maybe = if math.random() > 2 then nil else {
	add = function(self, n)
		return n
	end,
}
local makers = {
	make = function()
		return {
			add = function(self, n)
				return n
			end,
		}
	end,
	several = function()
		return 1, add
	end,
}
local later = TS.async(function()
	return {
		add = function(self, n)
			return n
		end,
	}
end)
local Tools = {}
do
	local _container = Tools
	local inner = {
		add = function(self, n)
			return {
				base = n,
				more = function(self, m)
					return m
				end,
			}
		end,
	}
	_container.inner = inner
end
local default = {
	add = function(self, n)
		return n
	end,
}
return {
	makeAdder = makeAdder,
	later = later,
	adder = adder,
	Holder = Holder,
	list = list,
	constant = constant,
	readonlyList = readonlyList,
	byName = byName,
	maybe = maybe,
	makers = makers,
	Tools = Tools,
	default = default,
}
