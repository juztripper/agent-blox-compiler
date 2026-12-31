--!strict
type Shake = { amplitude: number, frequency: number, duration: number, seed: number, elapsed: number }

local CameraShaker = {}
CameraShaker.__index = CameraShaker

export type CameraShaker = typeof(setmetatable({} :: { shakes: { Shake }, nextSeed: number }, CameraShaker))

function CameraShaker.new(): CameraShaker
	return setmetatable({ shakes = {}, nextSeed = 1 }, CameraShaker)
end

function CameraShaker.shake(self: CameraShaker, amplitude: number, duration: number, frequency: number?)
	table.insert(self.shakes, {
		amplitude = amplitude,
		frequency = frequency or 12,
		duration = duration,
		seed = self.nextSeed,
		elapsed = 0,
	})
	self.nextSeed += 1
end

function CameraShaker.update(self: CameraShaker, dt: number): Vector3
	local offset = Vector3.zero
	local shakes = self.shakes
	local size, kept = #shakes, 0
	for i, shake in shakes do
		local elapsed, duration = shake.elapsed + dt, shake.duration
		shake.elapsed = elapsed
		if elapsed < duration then
			local fade = 1 - elapsed / duration
			local time = elapsed * shake.frequency
			local seed = shake.seed
			offset += Vector3.new(
				math.noise(time, seed, 0),
				math.noise(time, seed, 10),
				math.noise(time, seed, 20)
			) * (shake.amplitude * fade * fade)
			-- the ones that go on move up, so that a frame makes no new list
			kept += 1
			if kept < i then
				shakes[kept] = shake
			end
		end
	end
	for i = size, kept + 1, -1 do
		shakes[i] = nil
	end
	return offset
end

function CameraShaker.isShaking(self: CameraShaker): boolean
	return #self.shakes > 0
end

return { CameraShaker = CameraShaker }
