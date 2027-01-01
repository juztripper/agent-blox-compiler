--!strict
export type Goal =
	{ kind: "collect", item: string, count: number }
	| { kind: "defeat", enemy: string, count: number }
	| { kind: "reach", level: number }
export type Quest = { id: string, goals: { Goal }, reward: number }
export type QuestState = { progress: { number }, completed: boolean }
export type GameEvent =
	{ kind: "collected", item: string, amount: number }
	| { kind: "defeated", enemy: string }
	| { kind: "leveled", level: number }

local function target(goal: Goal): number
	return if goal.kind == "reach" then goal.level else goal.count
end

local function advance(goal: Goal, current: number, event: GameEvent): number
	if goal.kind == "collect" then
		if event.kind == "collected" and event.item == goal.item then
			return current + event.amount
		end
	elseif goal.kind == "defeat" then
		if event.kind == "defeated" and event.enemy == goal.enemy then
			return current + 1
		end
	elseif event.kind == "leveled" then
		return math.max(current, event.level)
	end
	return current
end

local Quests = {}

function Quests.startQuest(quest: Quest): QuestState
	return { progress = table.create(#quest.goals, 0), completed = false }
end

function Quests.updateQuest(quest: Quest, state: QuestState, event: GameEvent): QuestState
	if state.completed then
		return state
	end
	local progress: { number } = table.create(#quest.goals) :: any
	local completed = true
	for i, goal in quest.goals do
		local needed = target(goal)
		local current = math.min(advance(goal, state.progress[i], event), needed)
		progress[i] = current
		if current < needed then
			completed = false
		end
	end
	return { progress = progress, completed = completed }
end

function Quests.percentDone(quest: Quest, state: QuestState): number
	local sum = 0
	for i, goal in quest.goals do
		sum += state.progress[i] / target(goal)
	end
	return math.floor(sum / #quest.goals * 100)
end

return Quests
