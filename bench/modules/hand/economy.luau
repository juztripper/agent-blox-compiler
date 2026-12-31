--!strict
export type Transaction = { userId: number, source: string, amount: number, time: number }
export type SourceReport = { source: string, earned: number, spent: number, count: number }
export type Report = { net: number, players: number, median: number, sources: { SourceReport } }

local function median(values: { number }): number
	if #values == 0 then
		return 0
	end
	table.sort(values)
	local middle = #values // 2
	return if #values % 2 == 0 then (values[middle] + values[middle + 1]) / 2 else values[middle + 1]
end

local function byProfit(a: SourceReport, b: SourceReport): boolean
	return a.earned - a.spent > b.earned - b.spent
end

local Economy = {}

function Economy.createReport(transactions: { Transaction }, since: number): Report
	local bySource: { [string]: SourceReport } = {}
	local seen: { [number]: boolean } = {}
	local sources: { SourceReport } = {}
	local amounts: { number } = {}
	local players, net = 0, 0
	for _, transaction in transactions do
		if transaction.time < since then
			continue
		end
		local userId, source, amount = transaction.userId, transaction.source, transaction.amount
		if not seen[userId] then
			seen[userId] = true
			players += 1
		end
		local report = bySource[source]
		if not report then
			report = { source = source, earned = 0, spent = 0, count = 0 }
			bySource[source] = report
			table.insert(sources, report)
		end
		if amount >= 0 then
			report.earned += amount
		else
			report.spent -= amount
		end
		report.count += 1
		net += amount
		table.insert(amounts, amount)
	end
	table.sort(sources, byProfit)
	return { net = net, players = players, median = median(amounts), sources = sources }
end

function Economy.toText(report: Report): string
	local lines = { `net {report.net} from {report.players} players` }
	for i, entry in report.sources do
		table.insert(lines, `{i}. {entry.source}: +{entry.earned} -{entry.spent}`)
	end
	return table.concat(lines, "\n")
end

return Economy
