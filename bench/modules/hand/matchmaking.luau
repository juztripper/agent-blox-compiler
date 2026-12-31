--!strict
export type Ticket = { userId: number, rating: number, region: string, queuedAt: number }
export type Match = { region: string, players: { number }, averageRating: number }

local BASE_SPREAD = 100
local SPREAD_PER_SECOND = 10

local function allowedSpread(ticket: Ticket, now: number): number
	return BASE_SPREAD + (now - ticket.queuedAt) * SPREAD_PER_SECOND
end

local function groupByRegion(tickets: { Ticket }): { [string]: { Ticket } }
	local regions = {}
	for _, ticket in tickets do
		local group = regions[ticket.region]
		if group then
			table.insert(group, ticket)
		else
			regions[ticket.region] = { ticket }
		end
	end
	return regions
end

local function byRating(a: Ticket, b: Ticket): boolean
	return a.rating < b.rating
end

local function findMatches(tickets: { Ticket }, teamSize: number, now: number): { Match }
	local matches: { Match } = {}
	for region, group in groupByRegion(tickets) do
		table.sort(group, byRating)
		local start = 1
		while start + teamSize - 1 <= #group do
			local lowest = group[start]
			local highest = group[start + teamSize - 1]
			local spread = math.min(allowedSpread(lowest, now), allowedSpread(highest, now))
			if highest.rating - lowest.rating > spread then
				start += 1
				continue
			end
			local players: { number } = table.create(teamSize) :: any
			local ratings = 0
			for i = 1, teamSize do
				local ticket = group[start + i - 1]
				players[i] = ticket.userId
				ratings += ticket.rating
			end
			table.insert(matches, { region = region, players = players, averageRating = ratings / teamSize })
			start += teamSize
		end
	end
	return matches
end

return { findMatches = findMatches }
