-- Compiled from src/shared/privateFunctionsBase.ts
-- A class in another file extends this one through a variable of another type, so TypeScript doesn't see that it has a
-- method with the name of a private one. That has to replace it, as in JavaScript.
local Base = setmetatable({}, {
	__tostring = function()
		return "Base"
	end,
})
Base.__index = Base
function Base.new()
	return setmetatable({}, Base)
end
function Base:constructor()
end
function Base:step(value)
	return value + 1
end
function Base:other(value)
	return value * 2
end
function Base:run()
	return self:step(1) + self:other(1)
end
local Hidden = Base
return {
	Base = Base,
	Hidden = Hidden,
}
