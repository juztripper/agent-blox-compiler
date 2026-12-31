-- Compiled from src/shared/asyncNames.ts
local TS = require(game:GetService("ReplicatedStorage"):WaitForChild("include"):WaitForChild("RuntimeLib"))
-- Async functions have their names in stack traces and in the profiler. Luau only names a function where it is declared.
local names = {}
local function note()
	local name = debug.info(2, "n")
	table.insert(names, name or "?")
end
local function declared(rounds)
	note()
	return rounds
end
local declared = TS.async(declared)
local function assigned(rounds)
	note()
	return rounds
end
local assigned = TS.async(assigned)
local callsItself
function callsItself(rounds)
	note()
	return if rounds > 0 then callsItself(rounds - 1) else rounds
end
callsItself = TS.async(callsItself)
local later
local function useLater()
	return later()
end
function later()
	note()
end
later = TS.async(later)
local Loader = setmetatable({}, {
	__tostring = function()
		return "Loader"
	end,
})
Loader.__index = Loader
function Loader.new()
	local self = setmetatable({}, Loader)
	self:constructor()
	return self
end
function Loader:constructor()
	self.loaded = 0
	function self.field()
		note()
		self.loaded += 1
		return self.loaded
	end
	self.field = TS.async(self.field)
end
function Loader:method(count)
	note()
	return count + self.loaded
end
Loader.method = TS.async(Loader.method)
function Loader:make()
	note()
	return Loader.new()
end
Loader.make = TS.async(Loader.make)
function Loader.fixed()
	return note()
end
Loader.fixed = TS.async(Loader.fixed)
local function run()
	table.clear(names)
	local sum = 0
	local function add(value)
		sum += value
	end
	declared(1):andThen(add)
	assigned(10):andThen(add)
	callsItself(1):andThen(add)
	useLater()
	local loader = Loader.new()
	loader.field():andThen(add)
	loader:method(100):andThen(add)
	Loader.fixed()
	Loader:make()
	local function inner()
		note()
		return 1000
	end
	local inner = TS.async(inner)
	inner():andThen(add)
	return { table.concat(names, " "), sum }
end
return {
	run = run,
}
