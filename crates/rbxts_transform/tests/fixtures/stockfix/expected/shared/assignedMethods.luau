-- Compiled from src/shared/assignedMethods.ts
-- `this` in a function that is assigned to a method is the object of the method. roblox-ts writes such a function without
-- `self`, so that it reads the `self` around it, or `nil`, and refuses one with parameters.
local Carpenter = setmetatable({}, {
	__tostring = function()
		return "Carpenter"
	end,
})
Carpenter.__index = Carpenter
function Carpenter.new()
	local self = setmetatable({}, Carpenter)
	self:constructor()
	return self
end
function Carpenter:constructor()
	self.width = 100
end
function Carpenter:furnish(door)
	function door.open(self)
		return `open {self.width}`
	end
	function door.resize(self, by)
		self.width += by
		return self.width
	end
	-- a callback stays one
	function door.touched(by)
		return by * 2
	end
	return self.width
end
local function assigned()
	local door = {
		width = 4,
		resize = function()
			return 0
		end,
	}
	local _exp = door:resize(1)
	local _open = door.open
	local before = { _exp, _open and _open(door) or "none" }
	local width = Carpenter.new():furnish(door)
	local _length = #before
	local _array = table.move(before, 1, _length, 1, table.create(_length + 5))
	_array[_length + 1] = width
	local _open_1 = door.open
	_array[_length + 2] = _open_1 and _open_1(door) or "none"
	_array[_length + 3] = door:resize(3)
	_array[_length + 4] = door.touched(5)
	_array[_length + 5] = door.width
	return _array
end
return {
	assigned = assigned,
}
