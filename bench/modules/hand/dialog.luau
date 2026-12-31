--!strict
export type Choice = {
	text: string,
	next: string?,
	requires: { flag: string?, coins: number? }?,
	sets: string?,
}
export type Line = { speaker: string, text: string, choices: { Choice } }
export type Context = { playerName: string, coins: number, flags: { [string]: boolean } }
export type DialogTree = { [string]: Line }

local Dialog = {}
Dialog.__index = Dialog

export type Dialog = typeof(setmetatable({} :: { tree: DialogTree, context: Context, current: string? }, Dialog))

function Dialog.new(tree: DialogTree, context: Context, start: string?): Dialog
	return setmetatable({ tree = tree, context = context, current = start or "start" }, Dialog)
end

local function isAvailable(choice: Choice, context: Context): boolean
	local requires = choice.requires
	if not requires then
		return context.coins >= 0
	end
	local flag = requires.flag
	return (not flag or context.flags[flag]) and context.coins >= (requires.coins or 0)
end

function Dialog.getLine(self: Dialog): { speaker: string, text: string, choices: { string } }?
	local current, context = self.current, self.context
	if not current then
		return nil
	end
	local line = self.tree[current]
	local choices = {}
	for _, choice in line.choices do
		if isAvailable(choice, context) then
			table.insert(choices, choice.text)
		end
	end
	return {
		speaker = line.speaker,
		text = (string.gsub(line.text, "{name}", context.playerName)),
		choices = choices,
	}
end

-- The index counts the available choices from 0.
function Dialog.choose(self: Dialog, index: number): boolean
	local current, context = self.current, self.context
	if not current then
		return false
	end
	for _, choice in self.tree[current].choices do
		if not isAvailable(choice, context) then
			continue
		elseif index > 0 then
			index -= 1
			continue
		end
		if choice.requires and choice.requires.coins then
			context.coins -= choice.requires.coins
		end
		if choice.sets then
			context.flags[choice.sets] = true
		end
		self.current = choice.next
		return true
	end
	return false
end

function Dialog.isOver(self: Dialog): boolean
	return self.current == nil
end

return { Dialog = Dialog }
