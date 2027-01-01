-- What the runtime library and the modules use of Roblox, for Luau's command line program. Nothing here waits: the
-- modules' reads answer at once.
local task = {}

function task.spawn(callback, ...)
	local thread = if type(callback) == "thread" then callback else coroutine.create(callback)
	local success, message = coroutine.resume(thread, ...)
	if not success then
		error(message, 0)
	end
	return thread
end

local deferred = {}
function task.defer(callback, ...)
	table.insert(deferred, table.pack(callback, ...))
end
-- Roblox does this at the end of the frame, the benchmark after a slice
function task.runDeferred()
	local list = deferred
	deferred = {}
	for _, entry in list do
		task.spawn(table.unpack(entry, 1, entry.n))
	end
end

function task.wait()
	error("nothing here waits")
end
task.delay = task.wait
task.cancel = coroutine.close

local service = { Heartbeat = {} }
local game = {}
function game:GetService()
	return service
end

return { game = game, script = {}, task = task }
