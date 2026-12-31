-- Compiled from src/shared/nativeFunctions.ts
local TS = require(game:GetService("ReplicatedStorage"):WaitForChild("include"):WaitForChild("RuntimeLib"))
-- `/** @native */` above a function is Luau's `@native`. roblox-ts keeps it as a comment.
@native
local function declared(value)
	return value + 1
end
-- Doubles it.
@native
local function assigned(value)
	return value * 2
end
@native
local function later(value)
	return value
end
local later = TS.async(later)
local function counted(count)
	return TS.makeGenerator(@native function(_yield)
		for i = 0, math.ceil(count) - 1 do
			_yield(i)
		end
	end)
end
@native
local function careful(value)
	local _success, _result = pcall(@native function()
		if value > 1 then
			error("too much")
		end
		return value
	end)
	if not _success then
		return -1
	end
	return _result
end
@native
local function overloaded(value)
	return tostring(value)
end
local Mover = setmetatable({}, {
	__tostring = function()
		return "Mover"
	end,
})
Mover.__index = Mover
function Mover.new(speed)
	local self = setmetatable({}, Mover)
	self:constructor(speed)
	return self
end
@native
function Mover:constructor(speed)
	self.speed = speed
	@native
	function self.field(value)
		return value + self.speed
	end
end
@native
function Mover:move(value)
	return value * self.speed
end
-- Not @native, because it is called once.
function Mover:make()
	return Mover.new(3)
end
Mover.make = TS.async(Mover.make)
@native
function Mover.fixed(value)
	return value
end
local object = {
	arrow = @native function(value)
		return value - 1
	end,
	method = @native function(self, value)
		return value - 2
	end,
}
local function run()
	local handlers = {}
	@native
	function handlers.onHit(value)
		return value * 10
	end
	local mover = Mover.new(2)
	local sum = 0
	local _next = counted(3).next
	while true do
		local _result = _next()
		if _result.done then
			break
		end
		local value = _result.value
		sum += value
	end
	later(5):andThen(function(value)
		sum += value
		return sum
	end)
	Mover:make():andThen(function(made)
		local _readable = sum
		sum = _readable + made:move(100)
		return sum
	end)
	-- a function with the tag stays one
	local _exp = { 1, 2 }
	local _arg0 = @native function(value)
		return value + 1
	end
	-- ▼ ReadonlyArray.map ▼
	local list = table.create(#_exp)
	for _k, _v in _exp do
		list[_k] = _arg0(_v)
	end
	-- ▲ ReadonlyArray.map ▲
	return { declared(1), assigned(2), careful(1), careful(2), overloaded(3), mover.field(1), Mover.fixed(4), mover:move(5), object.arrow(1), object:method(1), handlers.onHit(1), list[2], sum }
end
return {
	assigned = assigned,
	object = object,
	run = run,
}
