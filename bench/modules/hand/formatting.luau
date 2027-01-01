--!strict
local SUFFIXES = { "K", "M", "B", "T" }

local Formatting = {}

function Formatting.abbreviate(value: number): string
	local sign = if value < 0 then "-" else ""
	local left = math.abs(value)
	if left < 1000 then
		return `{sign}{math.floor(left)}`
	end
	local index = 0
	while left >= 1000 and index < #SUFFIXES do
		left /= 1000
		index += 1
	end
	return string.format("%s%.1f%s", sign, left, SUFFIXES[index])
end

function Formatting.withCommas(value: number): string
	local digits = tostring(math.floor(math.abs(value)))
	local grouped = string.gsub(string.reverse(digits), "(%d%d%d)", "%1,")
	local text = string.gsub(string.reverse(grouped), "^,", "")
	return if value < 0 then "-" .. text else text
end

function Formatting.formatTime(seconds: number): string
	local hours = seconds // 3600
	local minutes = seconds % 3600 // 60
	local rest = seconds // 1 % 60
	if hours > 0 then
		return string.format("%d:%02d:%02d", hours, minutes, rest)
	end
	return string.format("%d:%02d", minutes, rest)
end

function Formatting.titleCase(text: string): string
	local words = string.split(text, " ")
	for i, word in words do
		words[i] = string.upper(string.sub(word, 1, 1)) .. string.lower(string.sub(word, 2))
	end
	return table.concat(words, " ")
end

return Formatting
