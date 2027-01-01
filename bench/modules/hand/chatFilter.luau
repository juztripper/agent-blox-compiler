--!strict
export type FilterResult = { text: string, blocked: number }

local LOOKALIKES = { ["0"] = "o", ["1"] = "i", ["3"] = "e", ["4"] = "a", ["5"] = "s", ["@"] = "a", ["$"] = "s" }

local function normalize(word: string): string
	local letters = string.gsub(string.lower(word), "[01345@$]", LOOKALIKES)
	return (string.gsub(letters, "%A", ""))
end

local ChatFilter = {}
ChatFilter.__index = ChatFilter

export type ChatFilter = typeof(setmetatable({} :: {
	words: { [string]: boolean },
	lastMessages: { [number]: { text: string, time: number } },
	cooldown: number,
}, ChatFilter))

function ChatFilter.new(words: { string }, cooldown: number?): ChatFilter
	local set = {}
	for _, word in words do
		set[normalize(word)] = true
	end
	return setmetatable({ words = set, lastMessages = {}, cooldown = cooldown or 1 }, ChatFilter)
end

function ChatFilter.filter(self: ChatFilter, text: string): FilterResult
	local blocked, blockedWords = 0, self.words
	local words = string.split(text, " ")
	for i, word in words do
		if blockedWords[normalize(word)] then
			blocked += 1
			words[i] = string.rep("#", #word)
		end
	end
	return { text = table.concat(words, " "), blocked = blocked }
end

function ChatFilter.canSend(self: ChatFilter, userId: number, text: string, now: number): boolean
	local last = self.lastMessages[userId]
	if last and (now - last.time < self.cooldown or last.text == text) then
		return false
	end
	self.lastMessages[userId] = { text = text, time = now }
	return true
end

return { ChatFilter = ChatFilter }
