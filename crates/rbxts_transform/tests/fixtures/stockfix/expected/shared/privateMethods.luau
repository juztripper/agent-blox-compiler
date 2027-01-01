-- Compiled from src/shared/privateMethods.ts
local TS = require(game:GetService("ReplicatedStorage"):WaitForChild("include"):WaitForChild("RuntimeLib"))
-- A private method is on the class like any other, also one that doesn't use `this`: a spec replaces it, a helper looks for
-- it, and a class that TypeScript takes for something else extends it.
local Base = TS.import(script, game:GetService("ReplicatedStorage"), "shared", "privateMethodsOther").Base
local Shop = setmetatable({}, {
	__tostring = function()
		return "Shop"
	end,
})
Shop.__index = Shop
function Shop.new()
	return setmetatable({}, Shop)
end
function Shop:priceOf(count)
	return count * 2
end
function Shop:total(count)
	return self:priceOf(count)
end
local function spyOn(target, name)
	local spy = {
		calls = 0,
	}
	target[name] = function()
		spy.calls += 1
		return 1
	end
	return spy
end
local function replacedByName()
	local shop = Shop.new()
	local before = shop:total(10)
	local spy = spyOn(shop, "priceOf")
	return { before, shop:total(10), spy.calls }
end
local function hasPrices(value)
	return value.priceOf ~= nil
end
local function found()
	local shop = Shop.new()
	return if hasPrices(shop) then shop:priceOf(4) else "missing"
end
local Loud = setmetatable({}, {
	__tostring = function()
		return "Loud"
	end,
	__index = Base,
})
Loud.__index = Loud
function Loud.new(...)
	local self = setmetatable({}, Loud)
	self:constructor(...)
	return self
end
function Loud:constructor(...)
	Base.constructor(self, ...)
end
function Loud:text()
	return "loud"
end
local function replacedBySubclass()
	return Loud.new():say()
end
return {
	replacedByName = replacedByName,
	found = found,
	replacedBySubclass = replacedBySubclass,
}
