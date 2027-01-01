--!native
-- Compiled from src/shared/nativeTypes.ts
-- Parameters that hold a Vector3 have types, because Luau's native code takes operands for numbers otherwise.
local HALF = 0.5
local function lerp(from: Vector3, to: Vector3, alpha: number)
	return from + (to - from) * alpha
end
-- the fields that the function uses
local function step(bodies: { { position: Vector3, velocity: Vector3, drag: number } }, dt: number)
	for _, body in bodies do
		body.velocity = body.velocity * (1 - body.drag * dt)
		body.position = body.position + body.velocity * dt
	end
	-- ▼ ReadonlyArray.map ▼
	local _newValue = table.create(#bodies)
	for _k, _body in bodies do
		local position = _body.position
		_newValue[_k] = position
	end
	-- ▲ ReadonlyArray.map ▲
	return _newValue
end
local function unpacked(
	_body: { position: Vector3, velocity: Vector3 },
	_param: { Vector3 },
	seconds: number?
)
	local position, velocity = _body.position, _body.velocity
	local first, second = _param[1], _param[2]
	if seconds == nil then
		seconds = 1
	end
	return position + velocity * seconds + first - second
end
local function maybe(offset: Vector3?, base: Vector3, scale: number?)
	return if offset then base + offset else base * (scale or 2)
end
local function sum(places: { [string]: Vector3 }, more: { { at: Vector3 } })
	local total = Vector3.zero
	for _, place in places do
		total = total + place
	end
	for _, _binding in more do
		local at = _binding.at
		total = total + at
	end
	return total
end
-- Luau writes `0.5 * t` as `t * 0.5` if it knows that `t` is a number, so these have no types
local function fallen(from, gravity, t)
	return from + gravity * (0.5 * t * t)
end
local function halfway(from)
	return HALF * from.X
end
-- nothing to gain: no types
local function spawned(position, velocity)
	return {
		position = position,
		velocity = velocity,
		drag = 0,
		name = "body",
	}
end
local function total(a, b)
	return a + b
end
-- Roblox's objects are no tables
local function touched(part, by: Vector3)
	return part.Position + by
end
local Path = setmetatable({}, {
	__tostring = function()
		return "Path"
	end,
})
Path.__index = Path
function Path.new(from: Vector3, to: Vector3)
	local self = setmetatable({}, Path)
	self.from = from
	self.length = 0
	self.length = (to - from).X
	return self
end
function Path:at(offset: Vector3, distance: number)
	return self.from + offset * (distance / self.length)
end
local function chase(
	body: { target: any, ready: any, position: Vector3, velocity: Vector3 },
	dt: number
)
	local target = body.target
	if target and body:ready() then
		body.velocity = body.velocity + (target - body.position) * dt
	end
	return body.velocity
end
local Flock = setmetatable({}, {
	__tostring = function()
		return "Flock"
	end,
})
Flock.__index = Flock
function Flock.new()
	return setmetatable({}, Flock)
end
function Flock:moved(_body: { position: Vector3, velocity: Vector3 }, dt: number)
	local position, velocity = _body.position, _body.velocity
	return position + velocity * dt
end
function Flock:between(from: Vector3, to: Vector3)
	return to - from
end
function Flock:places(bodies, target)
	-- ▼ ReadonlyArray.map ▼
	local _newValue = table.create(#bodies)
	local _last = if getmetatable(bodies) == nil then table.maxn(bodies) else math.huge
	for _k, body in bodies do
		if _k > _last then
			continue
		end
		_newValue[_k] = Flock:between(self:moved(body, 2), target)
	end
	-- ▲ ReadonlyArray.map ▲
	return _newValue
end
local function run()
	local one = Vector3.one
	local body = spawned(one, one)
	local function wrong(value)
		return value
	end
	local _exp = lerp(Vector3.zero, one, 0.5)
	local _exp_1 = step({ body }, 2)[1]
	local _exp_2 = unpacked(body, { one, one })
	local _exp_3 = sum({
		a = one,
	}, { {
		at = one,
	} })
	local _exp_4 = halfway(one)
	local _exp_5 = Path.new(Vector3.zero, one):at(one, 3)
	local _exp_6 = (pcall(lerp, wrong(nil), one, 1))
	local _exp_7 = touched({
		Position = one,
	}, one)
	local _exp_8 = Flock.new():places({ body }, one)[1]
	local _object = table.clone(spawned(one, one))
	setmetatable(_object, nil)
	_object.target = one * 3
	_object.name = "a"
	function _object.ready()
		return true
	end
	local _exp_9 = chase(_object, 2)
	local _object_1 = table.clone(spawned(one, one))
	setmetatable(_object_1, nil)
	_object_1.name = "b"
	function _object_1.ready()
		return true
	end
	local _exp_10 = { _exp, _exp_1, _exp_2, maybe(nil, one), maybe(one, one), _exp_3, fallen(one, one, 2), _exp_4, _exp_5, lerp(wrong(1), wrong(3), 0.5), maybe(wrong("5"), wrong(1)), _exp_6, total(1, 2), _exp_7, _exp_8, _exp_9, chase(_object_1, 2) }
	-- ▼ ReadonlyArray.map ▼
	local _newValue = table.create(#_exp_10)
	for _k, value in _exp_10 do
		_newValue[_k] = tostring(value)
	end
	-- ▲ ReadonlyArray.map ▲
	return _newValue
end
return {
	lerp = lerp,
	step = step,
	unpacked = unpacked,
	maybe = maybe,
	sum = sum,
	fallen = fallen,
	halfway = halfway,
	spawned = spawned,
	total = total,
	touched = touched,
	run = run,
}
