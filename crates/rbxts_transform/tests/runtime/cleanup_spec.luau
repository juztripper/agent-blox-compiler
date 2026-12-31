-- `finally` blocks of threads that are closed: `TS.try` runs them when a promise is cancelled.
local task = require("@lune/task")

return {
	["cancelling an async function runs its finally blocks once, innermost first"] = function(expect, load)
		local TS = load()
		local log = {}
		local promise = TS.async(function()
			TS.try(function()
				TS.try(function()
					TS.await(TS.Promise.new(function() end))
					table.insert(log, "never")
				end, function()
					table.insert(log, "caught")
				end, function()
					table.insert(log, "inner")
				end)
			end, nil, function()
				table.insert(log, "outer")
			end)
		end)()
		promise:finally(function()
			table.insert(log, "promise")
		end)
		promise:cancel()
		expect.equal(log, { "inner", "outer", "promise" })
		task.wait(0.02)
		expect.equal(#log, 3)
	end,

	["a finally block that has run does not run again"] = function(expect, load)
		local TS = load()
		local log = {}
		local promise = TS.async(function()
			TS.try(function() end, nil, function()
				table.insert(log, "done")
			end)
			TS.await(TS.Promise.new(function() end))
		end)()
		promise:cancel()
		task.wait(0.02)
		expect.equal(log, { "done" })
	end,

	["a cancelled finally block can wait, and an error in one is reported"] = function(expect, load)
		local reported = {}
		local TS = load({
			task = setmetatable({
				spawn = function(callback, ...)
					return task.spawn(function(...)
						local ok, message = pcall(callback, ...)
						if not ok then
							table.insert(reported, message)
						end
					end, ...)
				end,
			}, { __index = task }),
		})
		local log = {}
		local thread = coroutine.create(function()
			TS.try(function()
				TS.try(function()
					TS.try(function()
						coroutine.yield()
					end, nil, function()
						error("broken", 0)
					end)
				end, nil, function()
					task.wait(0.01)
					table.insert(log, "waited")
				end)
			end, nil, function()
				table.insert(log, "outer")
			end)
		end)
		coroutine.resume(thread)
		TS.Promise._closeThread(thread)
		expect.equal(log, {})
		task.wait(0.05)
		expect.equal(log, { "waited", "outer" })
		expect.equal(reported, { "broken" })
	end,

	["a promise that settles closes what is left of its executor"] = function(expect, load)
		local TS = load()
		local log = {}
		TS.Promise.new(function(resolve)
			TS.try(function()
				resolve(1)
				task.wait(0.01)
				table.insert(log, "never")
			end, nil, function()
				table.insert(log, "finally")
			end)
		end):await()
		task.wait(0.03)
		expect.equal(log, { "finally" })
	end,
}
