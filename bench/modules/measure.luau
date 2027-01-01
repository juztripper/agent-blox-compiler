--!strict
--!optimize 2
-- Times the versions of a module in turns. Used by Luau's command line program and in Roblox.
local measure = {}

export type Round = () -> ...any
-- for each version: seconds of a round, and that divided by the one of the first version in the same turn
export type Timing = { rounds: { number }, ratios: { number } }

type Entry = { key: any, number: number?, text: string, value: any }

local MIN_TURNS = 7

function measure.median(values: { number }): number
	local sorted = table.clone(values)
	table.sort(sorted)
	local middle = #sorted // 2
	return if #sorted % 2 == 0 then (sorted[middle] + sorted[middle + 1]) / 2 else sorted[middle + 1]
end

-- Everything that a round returned, as text: keys in order, numbers with 12 digits, functions and what they
-- inherit left out.
function measure.describe(...: any): string
	local parts: { string } = {}
	local function add(value: any)
		local kind = type(value)
		if kind == "table" then
			local entries: { Entry } = {}
			for key, inner in value do
				if type(inner) ~= "function" then
					local number = if type(key) == "number" then key else nil
					table.insert(entries, { key = key, number = number, text = `{type(key)}{key}`, value = inner })
				end
			end
			table.sort(entries, function(a: Entry, b: Entry)
				if a.number and b.number then
					return a.number < b.number
				end
				return a.text < b.text
			end)
			table.insert(parts, "{")
			for _, entry in entries do
				table.insert(parts, `{entry.key}=`)
				add(entry.value)
				table.insert(parts, ",")
			end
			table.insert(parts, "}")
		elseif kind == "number" then
			table.insert(parts, string.format("%.12g", value))
		else
			table.insert(parts, tostring(value))
		end
	end
	for i = 1, select("#", ...) do
		add((select(i, ...)))
		table.insert(parts, ";")
	end
	return table.concat(parts)
end

-- `seconds` is for all the versions together. `pause` is called between slices.
function measure.time(versions: { Round }, seconds: number, slice: number, pause: (() -> ())?): { Timing }
	local clock = os.clock
	local timings: { Timing } = {}
	for i = 1, #versions do
		timings[i] = { rounds = {}, ratios = {} }
	end
	-- how many rounds fill a slice
	local rounds = 0
	local start = clock()
	repeat
		versions[1]()
		rounds += 1
	until clock() - start >= slice
	local turn = 0
	local spent = 0
	repeat
		turn += 1
		for i = 1, #versions do
			local which = (i + turn) % #versions + 1
			local round = versions[which]
			local before = clock()
			for _ = 1, rounds do
				round()
			end
			local took = clock() - before
			spent += took
			timings[which].rounds[turn] = took / rounds
		end
		for _, timing in timings do
			timing.ratios[turn] = timing.rounds[turn] / timings[1].rounds[turn]
		end
		if pause then
			pause()
		end
	until spent >= seconds and turn >= MIN_TURNS
	return timings
end

-- KB that a round allocates. The collector can run in between, and then the difference is smaller: so the largest of
-- several.
function measure.garbage(round: Round): number
	local rounds = 1
	local function grow(): number
		local before = gcinfo()
		for _ = 1, rounds do
			round()
		end
		return gcinfo() - before
	end
	while rounds < 512 and grow() < 128 do
		rounds *= 2
	end
	local most = 0
	for _ = 1, 6 do
		most = math.max(most, grow() / rounds)
	end
	return most
end

return measure
