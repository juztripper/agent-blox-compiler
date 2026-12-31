-- Runs compiled programs one after another in one Lune, each with globals and a runtime library of its own:
--     lune run run.luau <file with the jobs>
-- Writes `start <number>` and `done <number> <what the program printed, escaped>` for each.
--
-- The clock is a stand-in that jumps to whatever waits next, so nothing really waits and the order is always the same.
local fs = require("@lune/fs")
local luau = require("@lune/luau")
local process = require("@lune/process")
local roblox = require("@lune/roblox")
local serde = require("@lune/serde")

type Job = { number: number, folder: string, include: string, files: { [string]: string } }

local MAX_LINES = 2000
local MAX_SECONDS = 10000

local function show(value: any): string
	local kind = type(value)
	if kind == "table" then
		local metatable = getmetatable(value)
		return if type(metatable) == "table" and metatable.__tostring then tostring(value) else "<table>"
	elseif kind == "function" or kind == "thread" then
		return `<{kind}>`
	end
	return tostring(value)
end

-- Lune adds a stack trace to errors that leave a coroutine
local function resumeCoroutine(thread, ...)
	local results = table.pack(coroutine.resume(thread, ...))
	if not results[1] and type(results[2]) == "string" then
		results[2] = string.gsub(string.gsub(results[2], "^runtime error: ", ""), "\nstack traceback:\n.*$", "")
	end
	return table.unpack(results, 1, results.n)
end
local coroutines = table.clone(coroutine)
coroutines.resume = resumeCoroutine
function coroutines.wrap(callback)
	local thread = coroutine.create(callback)
	return function(...)
		local results = table.pack(resumeCoroutine(thread, ...))
		if not results[1] then
			error(results[2], 0)
		end
		return table.unpack(results, 2, results.n)
	end
end

local function run(job: Job): string
	local lines = {}
	local function write(...)
		if #lines == MAX_LINES then
			table.insert(lines, "(more)")
		elseif #lines < MAX_LINES then
			local parts = table.pack(...)
			for i = 1, parts.n do
				parts[i] = show(parts[i])
			end
			table.insert(lines, table.concat(parts, " "))
		end
	end

	-- the engine's scheduler
	local now, added = 0, 0
	local waiting = {}
	local cancelled = setmetatable({}, { __mode = "k" })
	local function resume(thread, ...)
		if cancelled[thread] then
			return
		end
		local ok, message = resumeCoroutine(thread, ...)
		if not ok then
			write("error:", message)
		end
	end
	local function toThread(callback)
		return if type(callback) == "thread" then callback else coroutine.create(callback)
	end
	local function schedule(seconds: number, callback, ...)
		local thread = toThread(callback)
		added += 1
		table.insert(waiting, { at = now + seconds, order = added, thread = thread, values = table.pack(...) })
		return thread
	end
	local FRAME = 1 / 60
	local task = {
		spawn = function(callback, ...)
			local thread = toThread(callback)
			if coroutine.status(thread) ~= "suspended" and not cancelled[thread] then
				error("cannot spawn non-suspended coroutine with arguments", 2)
			end
			resume(thread, ...)
			return thread
		end,
		defer = function(callback, ...)
			return schedule(0, callback, ...)
		end,
		delay = function(seconds: number?, callback, ...)
			return schedule(math.max(seconds or 0, FRAME), callback, ...)
		end,
		wait = function(seconds: number?)
			local started = now
			schedule(math.max(seconds or 0, FRAME), coroutine.running())
			coroutine.yield()
			return now - started
		end,
		cancel = function(thread)
			local status = coroutine.status(thread)
			if status == "running" or status == "normal" then
				error("cannot cancel thread", 2)
			end
			cancelled[thread] = true
			coroutine.close(thread)
		end,
	}
	local heartbeat = {
		Wait = function()
			return task.wait()
		end,
		Connect = function(_, callback)
			local connected = true
			local function step()
				if connected then
					task.spawn(callback, FRAME)
					task.delay(0, step)
				end
			end
			task.delay(0, step)
			return {
				Disconnect = function()
					connected = false
				end,
			}
		end,
	}

	-- the instances that the output asks for: the runtime library, and the files of the program
	local methods = {}
	function methods.FindFirstChild(self, name)
		return self.children[name]
	end
	function methods.WaitForChild(self, name)
		return self.children[name] or error(`{self:GetFullName()} has no {name}`, 2)
	end
	function methods.FindFirstAncestorWhichIsA()
		return nil
	end
	function methods.GetFullName(self)
		return if self.Parent and self.Parent.Parent then `{self.Parent:GetFullName()}.{self.Name}` else self.Name
	end
	local sources = {}
	local function add(parent, name: string, source: string?)
		local children = {}
		local instance = setmetatable({
			Name = name,
			ClassName = if source then "ModuleScript" else "Folder",
			Parent = parent,
			children = children,
		}, {
			__index = function(_, key)
				return methods[key] or children[key]
			end,
		})
		sources[instance] = source
		if parent then
			parent.children[name] = instance
		end
		return instance
	end
	local replicatedStorage = add(add(nil, "game"), "ReplicatedStorage")
	local include = add(replicatedStorage, "include")
	for _, name in { "RuntimeLib", "Promise" } do
		local path = `{job.include}/{name}.luau`
		add(include, name, fs.readFile(if fs.isFile(path) then path else `{job.include}/{name}.lua`)) -- roblox-ts 3.0.0
	end
	local program = add(add(replicatedStorage, "out"), job.folder)
	for name, path in job.files do
		add(program, name, fs.readFile(path))
	end
	local services = {
		ReplicatedStorage = replicatedStorage,
		RunService = {
			Heartbeat = heartbeat,
			IsStudio = function()
				return false
			end,
			IsRunning = function()
				return false
			end,
			IsClient = function()
				return false
			end,
			IsServer = function()
				return true
			end,
		},
	}

	local globals = table.clone(roblox :: any)
	globals._G = {}
	globals.shared = {}
	globals.coroutine = coroutines
	globals.task = task
	globals.wait = task.wait
	globals.print = write
	globals.warn = function(...)
		local rejected = string.match(tostring((...)), "^Unhandled Promise rejection:%s*([^\n]*)")
		if rejected then
			write("unhandled:", rejected)
		else
			write("warn:", ...)
		end
	end
	globals.time = function()
		return now
	end
	globals.tick = globals.time
	globals.os = setmetatable({ clock = globals.time }, { __index = os })
	globals.game = {
		GetService = function(_, name)
			return services[name] or error(`no stand-in for {name}`, 2)
		end,
	}
	local results = {}
	local function load(module)
		local environment = table.clone(globals)
		environment.script = module
		return luau.load(sources[module], { debugName = module.Name, environment = environment })
	end
	function globals.require(module)
		local result = results[module]
		if not result then
			result = table.pack(load(module)())
			if result.n ~= 1 then
				error("Module code did not return exactly one value", 0)
			end
			results[module] = result
		end
		return result[1]
	end

	local ok, main = pcall(load, program.children.main)
	if not ok then
		return "does not load: " .. tostring(main)
	end
	task.spawn(function()
		main()
	end)
	while #waiting > 0 and now < MAX_SECONDS do
		local first = 1
		for i, entry in waiting do
			local other = waiting[first]
			if entry.at < other.at or (entry.at == other.at and entry.order < other.order) then
				first = i
			end
		end
		local entry = table.remove(waiting, first) :: any
		now = math.max(now, entry.at)
		resume(entry.thread, table.unpack(entry.values, 1, entry.values.n))
	end
	return table.concat(lines, "\n")
end

local function escape(text: string): string
	return (string.gsub(text, "[%c\128-\255\\]", function(char)
		return string.format("\\%02x", string.byte(char))
	end))
end

for _, job: Job in serde.decode("json", fs.readFile(process.args[1])) do
	print(`start {job.number}`)
	print(`done {job.number} {escape(run(job))}`)
end
