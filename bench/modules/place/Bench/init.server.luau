--!strict
--!optimize 2
-- Measures the modules in ReplicatedStorage.Bench, and shows the table on the screen and in Output.
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local drivers = require(script.drivers)
local info = require(script.info) :: any
local measure = require(script.measure)
local screen = require(script.screen)

local SIDES = { "hand", "roblox-ts", "ours" }
local MODES = { "interpreted", "native" }
local SIZES: { number } = info.sizes
local PASSES: number = info.passes
-- for a module, a size and the three versions together, in a pass
local SECONDS: number = info.seconds
local SLICE = 0.001
-- how long this may keep Studio from drawing a frame
local BUSY = 0.03

type Cell = { times: { number }, ratios: { number }, garbage: number }

local lastPause = os.clock()
local function pause()
	if os.clock() - lastPause > BUSY then
		task.wait()
		lastPause = os.clock()
	end
end

local function geomean(values: { number }): number
	local sum = 0
	for _, value in values do
		sum += math.log(value)
	end
	return math.exp(sum / #values)
end

-- cells[mode][module][size][side]
local cells: { [string]: { [string]: { [number]: { [string]: Cell } } } } = {}

local function prepare(mode: string, name: string, size: number, check: boolean): { measure.Round }
	local rounds = {}
	for i, side in SIDES do
		local folder = (ReplicatedStorage :: any).Bench[mode][side].modules
		rounds[i] = drivers[name](require(folder[name]) :: any, size)
	end
	-- twice, because some rounds go on where the last one stopped
	for _ = 1, if check then 2 else 0 do
		local expected = measure.describe(rounds[1]())
		for i = 2, #SIDES do
			local got = measure.describe(rounds[i]())
			if got ~= expected then
				error(`{name} at {size}: {SIDES[i]} gives {string.sub(got, 1, 500)}\nby hand: {string.sub(expected, 1, 500)}`, 0)
			end
		end
	end
	return rounds
end

local function measureAll()
	local total = PASSES * #MODES * #info.modules
	local done = 0
	for pass = 1, PASSES do
		for _, name in info.modules do
			for _, mode in MODES do
				for _, size in SIZES do
					local rounds = prepare(mode, name, size, pass == 1)
					pause()
					local timings = measure.time(rounds, SECONDS, SLICE, pause)
					cells[mode] = cells[mode] or {}
					cells[mode][name] = cells[mode][name] or {}
					local bySide = cells[mode][name][size] or {}
					cells[mode][name][size] = bySide
					for i, side in SIDES do
						local cell: Cell = bySide[side] or { times = {}, ratios = {}, garbage = 0 }
						bySide[side] = cell
						table.insert(cell.times, measure.median(timings[i].rounds))
						table.insert(cell.ratios, measure.median(timings[i].ratios))
						if pass == 1 and size == info.garbageSize then
							cell.garbage = measure.garbage(rounds[i])
							pause()
						end
					end
				end
				done += 1
				screen.show(`Measuring: {math.floor(done / total * 100)} %. It takes about a minute.`)
			end
		end
	end
end

-- times the version written by hand
local function ratio(mode: string, name: string, side: string): number
	local values = {}
	for i, size in SIZES do
		values[i] = measure.median(cells[mode][name][size][side].ratios)
	end
	return geomean(values)
end

local function overall(mode: string, side: string, names: { string }): string
	local means = {}
	for i, name in names do
		means[i] = ratio(mode, name, side)
	end
	local mean = geomean(means)
	local low, high = mean, mean
	for pass = 1, PASSES do
		local values = {}
		for _, name in names do
			for _, size in SIZES do
				table.insert(values, cells[mode][name][size][side].ratios[pass])
			end
		end
		low = math.min(low, geomean(values))
		high = math.max(high, geomean(values))
	end
	return string.format("%.2f ±%.2f", mean, math.max(high - mean, mean - low))
end

local function kilobytes(value: number): string
	return string.format(if value >= 100 then "%.0f" else "%.1f", value)
end

local function report(): string
	local rows: { { string } } = {}
	local head = { "" }
	for _, mode in MODES do
		for i = 2, #SIDES do
			table.insert(head, if mode == "native" then `{SIDES[i]}, native` else SIDES[i])
		end
	end
	table.insert(head, "KB")
	table.insert(head, "lines")
	table.insert(rows, head)

	local quick = {}
	for _, name in info.modules do
		local row = { name }
		for _, mode in MODES do
			for i = 2, #SIDES do
				table.insert(row, string.format("%.2f", ratio(mode, name, SIDES[i])))
			end
		end
		local garbage, lines = {}, {}
		for i, side in SIDES do
			garbage[i] = kilobytes(cells.interpreted[name][info.garbageSize][side].garbage)
			lines[i] = tostring(info.lines[name][side])
		end
		table.insert(row, table.concat(garbage, " / "))
		table.insert(row, table.concat(lines, " / "))
		table.insert(rows, row)
		if name ~= "asyncLoading" then
			table.insert(quick, name)
		end
	end
	for i, names in { info.modules, quick } do
		local row = { if i == 1 then "all" else "all but asyncLoading" }
		for _, mode in MODES do
			for j = 2, #SIDES do
				table.insert(row, overall(mode, SIDES[j], names))
			end
		end
		table.insert(row, "")
		table.insert(row, "")
		table.insert(rows, row)
	end

	-- as wide as the widest cell, so that it is a table on the screen and in an issue
	local widths = table.create(#head, 3)
	for _, row in rows do
		for i, cell in row do
			widths[i] = math.max(widths[i], utf8.len(cell) or #cell)
		end
	end
	local lines = {}
	for i, row in rows do
		local padded = {}
		for j, cell in row do
			local space = string.rep(" ", widths[j] - (utf8.len(cell) or #cell))
			padded[j] = if j == 1 then cell .. space else space .. cell
		end
		table.insert(lines, `| {table.concat(padded, " | ")} |`)
		if i == 1 then
			local rule = {}
			for j, width in widths do
				rule[j] = string.rep("-", if j == 1 then width else width - 1) .. (if j == 1 then "" else ":")
			end
			table.insert(lines, `| {table.concat(rule, " | ")} |`)
		end
	end

	-- the same code in both modes: how much faster it is says whether Studio ran native code at all
	local speedups = {}
	for i, name in info.modules do
		local size = SIZES[#SIZES]
		speedups[i] = measure.median(cells.interpreted[name][size].hand.times) / measure.median(cells.native[name][size].hand.times)
	end
	local speedup = geomean(speedups)
	local native = string.format("the modules written by hand run %.2f times as fast in native code", speedup)
	if speedup < 1.1 then
		native ..= ". THAT IS TOO LITTLE: native code seems to be off here, so don't use the columns `native`"
	end
	return table.concat({
		"Time of the compiled modules in Roblox, where the one written by hand takes 1. Less is better.",
		`KB: garbage of a round of size {info.garbageSize}. lines: of code. Both {table.concat(SIDES, " / ")}.`,
		"",
		table.concat(lines, "\n"),
		"",
		`- Roblox {version()}, {os.date("!%Y-%m-%d")}, {native}`,
		`- compiler: {info.commit}, roblox-ts: {info.robloxTs}, sizes: {table.concat(SIZES, ", ")}, passes: {PASSES}`,
		"- machine: (please write your processor and your system here)",
	}, "\n")
end

Players.PlayerAdded:Connect(screen.add)
for _, player in Players:GetPlayers() do
	screen.add(player)
end
screen.show("Measuring. It takes about a minute.")
-- until Studio is done with starting
task.wait(3)
lastPause = os.clock()

local success, message = pcall(measureAll)
if success then
	local text = report()
	screen.show(text)
	print(`\n{text}\n`)
else
	screen.show(`This failed. Please copy it into an issue:\n\n{message}`)
	error(message, 0)
end
