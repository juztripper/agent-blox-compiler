-- Compiled from src/shared/generators.ts
local TS = require(game:GetService("ReplicatedStorage"):WaitForChild("include"):WaitForChild("RuntimeLib"))
-- Hand-written exprs fixture: yield and yield*.
local function counter(n)
	return TS.makeGenerator(function(_yield)
		_yield()
		_yield(n)
		local received = _yield(n + 1)
		print(received)
		return 5
	end)
end
local function delegating(n)
	return TS.makeGenerator(function(_yield)
		TS.yieldAll(_yield, counter(n))
		local result = TS.yieldAll(_yield, counter(n + 1))
		print(result)
	end)
end
local function arrowLike()
	return TS.makeGenerator(function(_yield)
		local x = _yield(1)
		_yield(x * 2)
	end)
end
return {
	counter = counter,
	delegating = delegating,
	arrowLike = arrowLike,
}
