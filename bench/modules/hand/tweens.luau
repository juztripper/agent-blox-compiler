--!strict
export type Easing = "linear" | "quadOut" | "backOut"
export type Tween = {
	from: number,
	to: number,
	duration: number,
	easing: Easing,
	onUpdate: (value: number) -> (),
	onDone: (() -> ())?,
}

local EASINGS: { [Easing]: (t: number) -> number } = {
	linear = function(t)
		return t
	end,
	quadOut = function(t)
		return 1 - (1 - t) * (1 - t)
	end,
	backOut = function(t)
		return 1 + 2.70158 * (t - 1) ^ 3 + 1.70158 * (t - 1) ^ 2
	end,
}

local TweenQueue = {}
TweenQueue.__index = TweenQueue

export type TweenQueue = typeof(setmetatable({} :: { queue: { Tween }, elapsed: number }, TweenQueue))

function TweenQueue.new(): TweenQueue
	return setmetatable({ queue = {}, elapsed = 0 }, TweenQueue)
end

function TweenQueue.add(self: TweenQueue, ...: Tween): TweenQueue
	local queue = self.queue
	for i = 1, select("#", ...) do
		table.insert(queue, (select(i, ...)))
	end
	return self
end

function TweenQueue.update(self: TweenQueue, dt: number): boolean
	local queue = self.queue
	while dt > 0 do
		local tween = queue[1]
		if not tween then
			return false
		end
		local from, duration = tween.from, tween.duration
		local elapsed = self.elapsed + dt
		self.elapsed = elapsed
		dt = math.max(elapsed - duration, 0)
		local progress = if duration > 0 then math.min(elapsed / duration, 1) else 1
		tween.onUpdate(from + (tween.to - from) * EASINGS[tween.easing](progress))
		if progress < 1 then
			break
		end
		table.remove(queue, 1)
		self.elapsed = 0
		local onDone = tween.onDone
		if onDone then
			onDone()
		end
	end
	return #queue > 0
end

return { TweenQueue = TweenQueue }
