-- lune run bench/modules/try-place.luau <place.rbxl>
-- Runs the place's script in Lune with small stand-ins for what Lune lacks of Roblox, to know that it works before
-- somebody opens it in Studio. The times mean nothing.
local fs = require("@lune/fs")
local luau = require("@lune/luau")
local process = require("@lune/process")
local roblox = require("@lune/roblox")
local task = require("@lune/task")

local place = roblox.deserializePlace(fs.readFile(process.args[#process.args] or "target/bench/bench.rbxl"))

roblox.implementMethod("Instance", "WaitForChild", function(self, name)
	return self:FindFirstChild(name) or error(`{self:GetFullName()} has no {name}`)
end)
roblox.implementProperty("RunService", "Heartbeat", function()
	return {}
end)
for method, answer in { IsStudio = true, IsRunning = true, IsClient = false, IsServer = true } do
	roblox.implementMethod("RunService", method, function()
		return answer
	end)
end
local players = place:GetService("Players")
assert(players.CharacterAutoLoads == false, "the place makes characters")
local player = roblox.Instance.new("Player")
local gui = roblox.Instance.new("PlayerGui")
gui.Parent = player
roblox.implementProperty("Players", "PlayerAdded", function()
	return { Connect = function() end }
end)
roblox.implementMethod("Players", "GetPlayers", function()
	return { player }
end)

local printed = {}
local loaded = {}
local run
local function requireModule(module)
	assert(module.ClassName == "ModuleScript", "not a ModuleScript")
	local path = module:GetFullName()
	if not loaded[path] then
		loaded[path] = table.pack(run(module))
	end
	return table.unpack(loaded[path], 1, loaded[path].n)
end
function run(module)
	local source = module.Source
	assert(string.sub(source, 1, 2) == "--" or module.Name == "info", `{module:GetFullName()} has no directives`)
	local environment = {
		game = place,
		script = module,
		require = requireModule,
		task = task,
		version = function()
			return "stand-in"
		end,
		print = function(...)
			table.insert(printed, table.concat({ ... }, " "))
		end,
	}
	for name, value in roblox do
		environment[name] = value
	end
	local bytecode = luau.compile(source, { optimizationLevel = 2 })
	return luau.load(bytecode, { debugName = module:GetFullName(), environment = environment })()
end

run(place:GetService("ServerScriptService").Bench)

local box = gui.Bench:GetChildren()[1].Report
local text = box.Text
assert(#printed == 1 and string.find(printed[1], text, 1, true), "the screen and Output don't say the same")
assert(not box.TextEditable and not box.ClearTextOnFocus, "a click would clear the text")
local rows = select(2, string.gsub(text, "\n|", ""))
assert(rows == 25 + 4, `the table has {rows} rows`)
for _, bad in { "nil", "nan", "inf", "table:" } do
	assert(not string.find(text, `%f[%w]{bad}`), `the table has a {bad}`)
end
print(text)
print(`\nThe place works. Text: {box.Size}`)
