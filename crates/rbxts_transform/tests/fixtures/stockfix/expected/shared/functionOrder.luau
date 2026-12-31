--!strict
-- Compiled from src/shared/functionOrder.ts
local TS = require(game:GetService("ReplicatedStorage"):WaitForChild("include"):WaitForChild("RuntimeLib"))
-- JavaScript has the functions of a block ready when the block starts. roblox-ts declares only the name early, so a
-- function called above its declaration was nil, and one below a `return` was never written.
-- @param a a number
-- @param a a string
local function twice(a)
	return if type(a) == "number" then a * 2 else a .. a
end
local function setup()
	return `setup {twice(2)} {twice("a")}`
end
-- calls two helpers, one of them declared below it
local function main()
	return `main {setup()}`
end
-- `main` and what it calls go before this
local loaded = main()
local value, Defaults, Counter
local function atLoad()
	return { loaded, value.start(), Defaults.level, Counter.new():next() }
end
local Settings
local function starter()
	return Settings.name
end
-- a table of functions that are declared below it
value = {
	start = starter,
}
Settings = {
	name = "settings",
}
local function base()
	return 10
end
Defaults = {}
do
	local _container = Defaults
	local function makeLevel()
		return base() + 1
	end
	local level = makeLevel()
	_container.level = level
end
local function step()
	return 100
end
do
	Counter = setmetatable({}, {
		__tostring = function()
			return "Counter"
		end,
	})
	Counter.__index = Counter
	function Counter.new()
		local self = setmetatable({}, Counter)
		self:constructor()
		return self
	end
	function Counter:constructor()
	end
	function Counter:next()
		return Counter.first + step()
	end
	Counter.first = base() + 1
end
local api
local function afterReturn(kind)
	local isEven
	local function isOdd(n)
		return if n == 0 then false else isEven(n - 1)
	end
	function isEven(n)
		return if n == 0 then true else isOdd(n - 1)
	end
	local function early()
		return `early {isEven(4)} {isOdd(4)}`
	end
	if kind == "early" then
		return early()
	elseif kind == "table" then
		return api
	end
	for _, i in { 1, 2, 3 } do
		if i == 2 then
			local function inLoop()
				return `in loop {i} {early()}`
			end
			return inLoop()
		end
	end
	return "unreachable"
end
api = "api"
-- a function that stays below a closure is ready when the closure is first called
local function calledLater()
	local log = {}
	local write
	local function show(s)
		return write(s)
	end
	table.insert(log, "first")
	function write(s)
		table.insert(log, s)
	end
	show("second")
	local size = 2
	show(`size {size}`)
	return log
end
-- the variables that a moved function uses are declared before it
local function usesLaterVariables()
	local log = {}
	local constant, count, first, second
	local function record()
		local known = constant
		table.insert(log, if known == nil then "none" else `{known} {count} {first} {second}`)
	end
	record()
	constant = 1
	count = 0
	local _binding = { 3, 4 }
	first = _binding[1]
	second = _binding[2]
	record()
	count += 1
	record()
	return log
end
local function perIteration()
	local functions = {}
	for i = 0, 2 do
		local scaled
		local function get()
			return i + scaled
		end
		table.insert(functions, get)
		scaled = i * 10
	end
	-- ▼ ReadonlyArray.map ▼
	local _newValue = table.create(#functions)
	for _k = 1, #functions do
		local f = functions[_k]
		if f == nil then
			continue
		end
		_newValue[_k] = f()
	end
	-- ▲ ReadonlyArray.map ▲
	return _newValue
end
-- a switch is one scope: its functions are ready in every clause
local function inSwitch(kind)
	local log = {}
	local _exp = kind
	do
		local function depth(n)
			return if n == 0 then 0 else 1 + depth(n - 1)
		end
		local own
		local function show(s)
			local _arg2 = `{depth(2)}`
			-- ▼ Array.push ▼
			table.insert(log, s)
			table.insert(log, own or "nothing")
			table.insert(log, _arg2)
			-- ▲ Array.push ▲
		end
		local function label(n)
			return n
		end
		if _exp == 1 then
			show("one")
		elseif _exp == 2 then
			own = "own"
			show("two")
		elseif _exp == label(3) then
			table.insert(log, "three")
		else
			show("default")
		end
	end
	return log
end
local function inConstructor()
	local log = {}
	local Base = setmetatable({}, {
		__tostring = function()
			return "Base"
		end,
	})
	Base.__index = Base
	function Base.new(size)
		local self = setmetatable({}, Base)
		self:constructor(size)
		return self
	end
	function Base:constructor(size)
		self.size = size
	end
	local Box
	do
		local super = Base
		Box = setmetatable({}, {
			__tostring = function()
				return "Box"
			end,
			__index = super,
		})
		Box.__index = Box
		function Box.new(size)
			local self = setmetatable({}, Box)
			self:constructor(size)
			return self
		end
		function Box:constructor(size)
			local function double()
				return size * 2
			end
			super.constructor(self, double())
			self.area = self.size * self.size
			local function describe(area)
				return `{size} {area}`
			end
			table.insert(log, describe(self.area))
		end
	end
	Box.new(3)
	return log
end
local function generated()
	return TS.makeGenerator(function(_yield)
		local function one()
			return 1
		end
		_yield(one())
	end)
end
-- nothing calls `below` before its declaration, so it stays there
local function unchanged()
	local below
	local function caller()
		return below()
	end
	local Caller = setmetatable({}, {
		__tostring = function()
			return "Caller"
		end,
	})
	Caller.__index = Caller
	function Caller.new()
		local self = setmetatable({}, Caller)
		self:constructor()
		return self
	end
	function Caller:constructor()
	end
	function Caller:call()
		return below()
	end
	function below()
		return "below"
	end
	return { caller(), Caller.new():call() }
end
-- a global that is declared below its use stays a global
local function usesGlobal()
	return globalBelow(1)
end
-- JavaScript loads all imports first, also those below the code that uses them
local atOnce, throughFunction, throughConstant
local function usesLaterImports()
	return { atOnce, throughFunction, throughConstant }
end
local reads = TS.import(script, game:GetService("ReplicatedStorage"), "shared", "arrayLikes").reads
local firstOf = TS.import(script, game:GetService("ReplicatedStorage"), "shared", "arrayLikes")
local function read()
	return firstOf.reads({ 7 }, 0)[1]
end
atOnce = reads({ 8 }, 0)[1]
local function describe(n)
	return `first {reads({ n }, 0)[1]}`
end
throughFunction = describe(9)
throughConstant = read()
local _liveCounter = TS.import(script, game:GetService("ReplicatedStorage"), "shared", "liveCounter")
local addOne = _liveCounter.addOne
-- a function above an import reads what its module has by then, not a copy from when it loaded
local now
local function readsLiveImport()
	local before = now()
	addOne()
	return now() - before
end
function now()
	return _liveCounter.counted
end
return {
	atLoad = atLoad,
	afterReturn = afterReturn,
	calledLater = calledLater,
	usesLaterVariables = usesLaterVariables,
	perIteration = perIteration,
	inSwitch = inSwitch,
	inConstructor = inConstructor,
	generated = generated,
	unchanged = unchanged,
	usesGlobal = usesGlobal,
	usesLaterImports = usesLaterImports,
	readsLiveImport = readsLiveImport,
}
