--!strict
-- A text on the screen of every player that can be marked and copied, but not changed.
local screen = {}

local TEXT_SIZE = 14
local boxes: { [Player]: TextBox } = {}
local current = ""

local function update(box: TextBox)
	local longest, lines = 0, 0
	for _, line in string.split(current, "\n") do
		longest = math.max(longest, utf8.len(line) or #line)
		lines += 1
	end
	-- a letter of the font Code is half as wide as it is high
	local size = UDim2.fromOffset(longest * TEXT_SIZE * 0.6 + 24, lines * (TEXT_SIZE + 3) + 24)
	box.Text = current
	box.Size = size
	local frame = box.Parent :: ScrollingFrame
	frame.CanvasSize = size
end

function screen.add(player: Player)
	if boxes[player] then
		return
	end
	local gui = Instance.new("ScreenGui")
	gui.Name = "Bench"
	gui.ResetOnSpawn = false

	local frame = Instance.new("ScrollingFrame")
	frame.Size = UDim2.fromScale(1, 1)
	frame.BackgroundColor3 = Color3.fromRGB(24, 24, 27)
	frame.BorderSizePixel = 0
	frame.Parent = gui

	local box = Instance.new("TextBox")
	box.Name = "Report"
	box.BackgroundTransparency = 1
	box.Position = UDim2.fromOffset(12, 12)
	box.ClearTextOnFocus = false
	box.TextEditable = false
	box.MultiLine = true
	box.Font = Enum.Font.Code
	box.TextSize = TEXT_SIZE
	box.TextColor3 = Color3.fromRGB(240, 240, 240)
	box.TextXAlignment = Enum.TextXAlignment.Left
	box.TextYAlignment = Enum.TextYAlignment.Top
	box.Parent = frame

	boxes[player] = box
	update(box)
	gui.Parent = player:WaitForChild("PlayerGui")
end

function screen.show(text: string)
	current = text
	for _, box in boxes do
		update(box)
	end
end

return screen
