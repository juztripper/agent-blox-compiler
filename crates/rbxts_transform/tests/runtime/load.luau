-- Loads the runtime library (`include/RuntimeLib.luau`, `include/Promise.luau`) in Lune, for tests that run it.
-- Lune has no engine: `game` is a stand-in whose Heartbeat fires with Lune's scheduler, and instances are tables.
local fs = require("@lune/fs")
local luau = require("@lune/luau")
local task = require("@lune/task")

local Heartbeat = {}

function Heartbeat:Wait()
	return task.wait()
end

function Heartbeat:Connect(callback)
	local connected = true
	task.spawn(function()
		while connected do
			local delta = task.wait()
			if connected then
				callback(delta)
			end
		end
	end)
	return {
		Disconnect = function()
			connected = false
		end,
	}
end

local RunService = { Heartbeat = Heartbeat }

function RunService:IsStudio()
	return false
end

function RunService:IsRunning()
	return true
end

function RunService:IsClient()
	return false
end

local game = {}

function game:GetService()
	return RunService
end

-- Runs a module's source with these globals besides Luau's own. Returns its value, and a function that
-- lists the globals written so far.
local function run(name: string, source: string, globals: { [string]: any }): (any, () -> { string })
	local environment: any = { task = task, game = game }
	for key, value in globals do
		environment[key] = value
	end
	local chunk = luau.load(source, { debugName = name, environment = environment })
	local known = table.clone(getfenv(chunk))
	local value = chunk()
	return value, function()
		local written = {}
		for key in getfenv(chunk) do
			if known[key] == nil then
				table.insert(written, key)
			end
		end
		return written
	end
end

-- A fresh runtime library from the folder `include` (seen from the working directory). `globals` replaces what its
-- files see, such as `warn`, or `require` for modules other than Promise.
local function load(include: string, globals: { [string]: any }?): any
	local environment = table.clone(globals or {})
	local requireOther = environment.require
	local promiseScript = {}
	environment.script = { Parent = { Promise = promiseScript } }
	function environment.require(module)
		if module == promiseScript then
			return (run("Promise", fs.readFile(include .. "/Promise.luau"), globals or {}))
		end
		return requireOther(module)
	end
	return (run("RuntimeLib", fs.readFile(include .. "/RuntimeLib.luau"), environment))
end

return { load = load, run = run }
