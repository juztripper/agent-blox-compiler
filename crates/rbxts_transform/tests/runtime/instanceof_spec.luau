-- `TS.instanceof` over the classes that the compiler writes, and over tables that Luau code can make.
local function class(parent: any?)
	local new = setmetatable({}, { __index = parent })
	new.__index = new
	return new
end

return {
	["finds the class and its parents"] = function(expect, load)
		local instanceof = load().instanceof
		local animal = class()
		local dog = class(animal)
		local puppy = class(dog)
		local rex = setmetatable({}, puppy)
		for _, parent in { puppy, dog, animal } do
			expect.equal(instanceof(rex, parent), true)
		end
		expect.equal(instanceof(setmetatable({}, dog), puppy), false)
		expect.equal(instanceof(rex, class()), false)
		expect.equal(instanceof(puppy, dog), false)
	end,

	["asks a class that has its own answer"] = function(expect, load)
		local instanceof = load().instanceof
		local even = {
			instanceof = function(value)
				return value % 2 == 0
			end,
		}
		expect.equal({ instanceof(2, even), instanceof(3, even) }, { true, false })
	end,

	["other values are no instances"] = function(expect, load)
		local instanceof = load().instanceof
		local animal = class()
		for _, value in { 1, "a", true, {}, animal } do
			expect.equal(instanceof(value, animal), false)
		end
		expect.equal(instanceof(nil, animal), false)
		expect.equal(instanceof({}, nil), false)
	end,

	["metatables that lead nowhere"] = function(expect, load)
		local instanceof = load().instanceof
		local animal = class()
		local own = {}
		own.__index = own
		setmetatable(own, own)
		local a, b = {}, {}
		setmetatable(a, { __index = b })
		setmetatable(b, { __index = a })
		local locked = setmetatable({}, { __metatable = true })
		local named = setmetatable({}, { __metatable = "locked" })
		local computed = setmetatable({}, {
			__index = function()
				return nil
			end,
		})
		for _, metatable in { own, a, locked, named, computed } do
			expect.equal(instanceof(setmetatable({}, metatable), animal), false)
			expect.equal(instanceof(metatable, animal), false)
		end
	end,
}
