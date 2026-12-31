-- The specs of roblox-lua-promise 4.0.0 (`upstream/init.spec.lua`, unchanged) on our Promise. They were written for
-- TestEZ; this has what they use of it, and a clock that only `advanceTime` in them moves.
local fs = require("@lune/fs")
local task = require("@lune/task")

local runtime = require("./load")

local tests = {}
local count = 0

-- `task.delay` on the clock of `advanceTime`, which fires the first BindableEvent that the specs make
local clock = 0
local clockEvent
local delayed = {}
local fakeTask = table.clone(task)

function fakeTask.delay(seconds, callback)
	local thread = coroutine.create(callback)
	table.insert(delayed, { at = clock + seconds, thread = thread })
	return thread
end

function fakeTask.cancel(thread)
	for i, entry in delayed do
		if entry.thread == thread then
			table.remove(delayed, i)
			break
		end
	end
end

local Instance = {}

function Instance.new()
	local handlers, waiting = {}, {}
	local event = {}
	function event:Connect(callback)
		handlers[callback] = true
		return {
			Disconnect = function()
				handlers[callback] = nil
			end,
		}
	end
	function event:Wait()
		table.insert(waiting, coroutine.running())
		return coroutine.yield()
	end
	local bindable = { Event = event }
	clockEvent = clockEvent or bindable
	function bindable:Fire(...)
		for callback in table.clone(handlers) do
			task.spawn(callback, ...)
		end
		local threads = waiting
		waiting = {}
		for _, thread in threads do
			task.spawn(thread, ...)
		end
		if self == clockEvent then
			clock += ...
			table.sort(delayed, function(a, b)
				return a.at < b.at
			end)
			while delayed[1] and delayed[1].at < clock + 1e-9 do
				task.spawn(table.remove(delayed, 1).thread)
			end
		end
	end
	return bindable
end

local function expectation(value: any, negated: boolean): any
	local function verify(ok: boolean, what: string)
		if ok == negated then
			error(`expected {tostring(value)}{if negated then " not" else ""} {what}`, 3)
		end
	end
	local self = {}
	self.to = self
	self.be = self
	function self.ok()
		verify(value ~= nil, "to be ok")
	end
	function self.a(typeName: string)
		verify(type(value) == typeName, `to be a {typeName}`)
	end
	function self.equal(other: any)
		verify(value == other, `to equal {tostring(other)}`)
	end
	function self.throw(part: string?)
		local ok, message = pcall(value)
		verify(not ok and (not part or string.find(tostring(message), part, 1, true) ~= nil), `to throw {part or ""}`)
	end
	return setmetatable(self, {
		__index = function(_, key)
			assert(key == "never", key)
			return expectation(value, not negated)
		end,
	})
end

local path = {}
local environment: any = {
	script = {},
	Instance = Instance,
	expect = function(value)
		return expectation(value, false)
	end,
	describe = function(name, define)
		table.insert(path, name)
		define()
		table.remove(path)
	end,
	it = function(name, test)
		count += 1
		tests[string.format("%03d %s %s", count, table.concat(path, " "), name)] = function()
			-- a spec looks for this function of TestEZ in a stack trace
			local function runPlanNode()
				test()
			end
			runPlanNode()
		end
	end,
	itSKIP = function() end,
	require = function()
		return runtime.load("include", { task = fakeTask, warn = function() end }).Promise
	end,
}
-- some specs look for this name in a stack trace
runtime.run("init.spec", fs.readFile("tests/runtime/upstream/init.spec.lua"), environment)()

return tests
