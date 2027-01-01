-- luau -O2 [--codegen] bench.luau -a <mode> <module> <seconds> <first pass: 0 or 1> <sizes...>
-- The first pass compares what the versions return, and measures the garbage.
-- Prints for each size and version: size, version, microseconds of a round, times the hand-written one, KB of garbage.
local measure = require("./measure")
local drivers = require("./drivers")
local task = require("./roblox").task

local arguments = { ... }
local mode, name, seconds, isFirst = arguments[1], arguments[2], tonumber(arguments[3]), arguments[4] == "1"
local SIDES = { "hand", "roblox-ts", "ours" }

local modules = {}
for i, side in SIDES do
	modules[i] = require(`./{mode}/{side}/{name}`)
end
-- so much is alive that the collector doesn't start while the garbage is measured
local ballast

for index = 5, #arguments do
	local size = tonumber(arguments[index])
	local rounds = {}
	for i, module in modules do
		rounds[i] = drivers[name](module, size)
	end
	-- twice, because some rounds go on where the last one stopped
	for _ = 1, if isFirst then 2 else 0 do
		local expected = measure.describe(rounds[1]())
		for i = 2, #SIDES do
			local got = measure.describe(rounds[i]())
			if got ~= expected then
				print(`different\t{SIDES[i]}\t{size}\nby hand: {string.sub(expected, 1, 2000)}\n{SIDES[i]}: {string.sub(got, 1, 2000)}`)
				return
			end
		end
	end
	local timings = measure.time(rounds, seconds, 0.0005, task.runDeferred)
	if isFirst then
		ballast = ballast or table.create(4e6, 0)
	end
	for i, timing in timings do
		local garbage = 0
		if isFirst then
			collectgarbage("collect")
			garbage = measure.garbage(rounds[i])
		end
		print(`{size}\t{SIDES[i]}\t{measure.median(timing.rounds) * 1e6}\t{measure.median(timing.ratios)}\t{garbage}`)
	end
end
