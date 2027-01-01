--!strict
export type Entry = { userId: number, name: string, score: number, updatedAt: number }
export type Row = { rank: number, name: string, score: string, isLocal: boolean }

local function compare(a: Entry, b: Entry): boolean
	if a.score ~= b.score then
		return a.score > b.score
	end
	return a.updatedAt < b.updatedAt
end

local function toRow(entry: Entry, rank: number, localUserId: number): Row
	return {
		rank = rank,
		name = entry.name,
		score = tostring(entry.score),
		isLocal = entry.userId == localUserId,
	}
end

local function getRows(entries: { [number]: Entry }, limit: number, localUserId: number): { Row }
	local sorted = {}
	for _, entry in entries do
		table.insert(sorted, entry)
	end
	table.sort(sorted, compare)

	local shown = math.min(limit, #sorted)
	local rows: { Row } = table.create(shown + 1) :: any
	for rank = 1, shown do
		rows[rank] = toRow(sorted[rank], rank, localUserId)
	end
	local localEntry = entries[localUserId]
	local localRank = localEntry and table.find(sorted, localEntry)
	if localRank and localRank > limit then
		table.insert(rows, toRow(localEntry, localRank, localUserId))
	end
	return rows
end

return { getRows = getRows }
