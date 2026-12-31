-- Compiled from src/shared/superCalls.ts
-- A `super(…)` that isn't a statement of the constructor itself: roblox-ts set the properties of the class at the start of
-- the constructor, before those of the base class that they read.
local label = "outer"
local Weapon = setmetatable({}, {
	__tostring = function()
		return "Weapon"
	end,
})
Weapon.__index = Weapon
function Weapon.new(damage)
	local self = setmetatable({}, Weapon)
	self:constructor(damage)
	return self
end
function Weapon:constructor(damage)
	self.damage = damage
end
local function branches()
	local Sword
	do
		local super = Weapon
		Sword = setmetatable({}, {
			__tostring = function()
				return "Sword"
			end,
			__index = super,
		})
		Sword.__index = Sword
		function Sword.new(big, _label)
			local self = setmetatable({
				damage = nil,
				label = nil,
				total = nil,
				tag = nil,
			}, Sword)
			self:constructor(big, _label)
			return self
		end
		function Sword:constructor(big, _label)
			if _label == nil then
				_label = "own"
			end
			local function _initialize()
				self.label = _label
				self.total = self.damage * 2
				self.tag = label
			end
			local damage = if big then 10 else 5
			if big then
				super.constructor(self, damage)
				_initialize()
			else
				super.constructor(self, damage)
				_initialize()
			end
			self.total += 1
		end
	end
	local big, small = Sword.new(true), Sword.new(false, "given")
	return { big.total, big.tag, big.label, small.total, small.label }
end
local function inTry()
	local Checked
	do
		local super = Weapon
		Checked = setmetatable({}, {
			__tostring = function()
				return "Checked"
			end,
			__index = super,
		})
		Checked.__index = Checked
		function Checked.new(damage)
			local self = setmetatable({}, Checked)
			self:constructor(damage)
			return self
		end
		function Checked:constructor(damage)
			local function _initialize()
				self.half = self.damage / 2
			end
			local _success = pcall(function()
				if damage < 0 then
					error("negative")
				end
				super.constructor(self, damage)
				_initialize()
			end)
			if not _success then
				super.constructor(self, 1)
				_initialize()
			end
		end
	end
	return { Checked.new(4).half, Checked.new(-4).half }
end
local function asValue()
	local Either
	do
		local super = Weapon
		Either = setmetatable({}, {
			__tostring = function()
				return "Either"
			end,
			__index = super,
		})
		Either.__index = Either
		function Either.new(damage)
			local self = setmetatable({}, Either)
			self:constructor(damage)
			return self
		end
		function Either:constructor(damage)
			local function _initialize()
				self.half = self.damage / 2
			end
			local me
			if damage > 1 then
				super.constructor(self, damage)
				_initialize()
				me = self
			else
				super.constructor(self, 0)
				_initialize()
				me = self
			end
			assert(me == self)
		end
	end
	return { Either.new(4).half, Either.new(1).half }
end
-- a class in the constructor has its own
local function inside()
	local Outer
	do
		local super = Weapon
		Outer = setmetatable({}, {
			__tostring = function()
				return "Outer"
			end,
			__index = super,
		})
		Outer.__index = Outer
		function Outer.new(damage)
			local self = setmetatable({}, Outer)
			self:constructor(damage)
			return self
		end
		function Outer:constructor(damage)
			local function _initialize()
				self.next = self.damage + 1
			end
			local Inner
			do
				local super = Weapon
				Inner = setmetatable({}, {
					__tostring = function()
						return "Inner"
					end,
					__index = super,
				})
				Inner.__index = Inner
				function Inner.new()
					local self = setmetatable({}, Inner)
					self:constructor()
					return self
				end
				function Inner:constructor()
					super.constructor(self, damage)
					self.twice = self.damage * 2
				end
			end
			if damage == 1 then
				super.constructor(self, 100)
				_initialize()
			else
				super.constructor(self, Inner.new().twice)
				_initialize()
			end
		end
	end
	return { Outer.new(1).next, Outer.new(2).next }
end
return {
	branches = branches,
	inTry = inTry,
	asValue = asValue,
	inside = inside,
}
