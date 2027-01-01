-- What our Promise does otherwise than roblox-lua-promise 4.0.0: the numbered list at the top of `include/Promise.luau`.
local task = require("@lune/task")

return {
	["an error in a finally handler rejects its promise and stops nothing else"] = function(expect, load)
		local Promise = load().Promise
		local settle
		local promise = Promise.new(function(resolve)
			settle = resolve
		end)
		local others = 0
		local failing = promise:finally(function()
			error("cleanup failed")
		end)
		promise:finally(function()
			others += 1
		end)
		task.spawn(function()
			promise:await()
			others += 1
		end)
		settle(1)
		expect.equal(others, 2)
		local status, reason = failing:awaitStatus()
		expect.equal(status, "Rejected")
		expect.equal(string.find(tostring(reason), "cleanup failed", 1, true) ~= nil, true)
	end,

	["a promise can cancel itself"] = function(expect, load)
		local Promise = load().Promise
		local log = {}
		local promise
		promise = Promise.new(function()
			task.wait()
			promise:cancel()
			table.insert(log, "after")
			task.wait()
			table.insert(log, "never")
		end)
		promise:finally(function(status)
			table.insert(log, status)
		end)
		local child = promise:andThen(function() end)
		while #log < 2 do
			task.wait()
		end
		task.wait(0.05)
		expect.equal(log, { "Cancelled", "after" })
		expect.equal(child:getStatus(), "Cancelled")
	end,

	["an awaiting thread that was cancelled is not resumed"] = function(expect, load)
		local Promise = load().Promise
		local settle
		local inner = Promise.new(function(resolve)
			settle = resolve
		end)
		local spawned = {}
		local outer = Promise.new(function()
			inner:await()
			table.insert(spawned, "resumed")
		end)
		outer:cancel()
		settle()
		expect.equal(spawned, {})
		expect.equal(outer:getStatus(), "Cancelled")
	end,

	["all, some and any count a cancelled promise as rejected"] = function(expect, load)
		local Promise = load().Promise
		local AlreadyCancelled = Promise.Error.Kind.AlreadyCancelled
		local function cancelled()
			local promise = Promise.new(function() end)
			promise:cancel()
			return promise
		end
		local function kindOf(promise)
			local status, reason = promise:awaitStatus()
			return status == "Rejected" and Promise.Error.isKind(reason, AlreadyCancelled)
		end
		expect.equal(kindOf(Promise.all({ Promise.resolve(1), cancelled() })), true)
		expect.equal(kindOf(Promise.any({ cancelled(), cancelled() })), true)
		expect.equal(kindOf(Promise.some({ cancelled(), Promise.resolve(1) }, 2)), true)
		expect.equal({ Promise.any({ cancelled(), Promise.resolve(1) }):awaitStatus() }, { "Resolved", 1 })

		-- cancelled later, which cancels the promises that nothing else waits for
		local late, other = Promise.new(function() end), Promise.new(function() end)
		local all = Promise.all({ late, other })
		expect.equal(all:getStatus(), "Started")
		late:cancel()
		expect.equal(kindOf(all), true)
		expect.equal(other:getStatus(), "Cancelled")

		-- its own cancellation is no rejection
		local input = Promise.new(function() end)
		local aggregate = Promise.all({ input })
		aggregate:cancel()
		expect.equal(aggregate:getStatus(), "Cancelled")
		expect.equal(input:getStatus(), "Cancelled")
	end,

	["race goes on without cancelled promises, and rejects when there are no others"] = function(expect, load)
		local Promise = load().Promise
		local cancelled = Promise.new(function() end)
		cancelled:cancel()
		local settle
		local pending = Promise.new(function(resolve)
			settle = resolve
		end)
		local race = Promise.race({ cancelled, pending })
		expect.equal(race:getStatus(), "Started")
		settle(5)
		expect.equal({ race:awaitStatus() }, { "Resolved", 5 })

		local a, b = Promise.new(function() end), Promise.new(function() end)
		local none = Promise.race({ a, b })
		a:cancel()
		expect.equal(none:getStatus(), "Started")
		b:cancel()
		local status, reason = none:awaitStatus()
		expect.equal(status, "Rejected")
		expect.equal(Promise.Error.isKind(reason, Promise.Error.Kind.AlreadyCancelled), true)
	end,

	["a deferred promise can be cancelled before and after it starts"] = function(expect, load)
		local Promise = load().Promise
		local log = {}
		Promise.defer(function()
			table.insert(log, "started")
		end):cancel()
		local second = Promise.defer(function()
			table.insert(log, "second")
			task.wait(0.02)
			table.insert(log, "never")
		end)
		while #log == 0 do
			task.wait()
		end
		second:cancel()
		task.wait(0.05)
		expect.equal(log, { "second" })

		local third = Promise.defer(function(resolve)
			resolve(1, nil, 3)
		end)
		expect.equal(third:getStatus(), "Started")
		expect.equal({ third:awaitStatus() }, { "Resolved", 1, nil, 3 })
		local status, reason = Promise.defer(function()
			error("deferred")
		end):awaitStatus()
		expect.equal(status, "Rejected")
		expect.equal(Promise.Error.isKind(reason, Promise.Error.Kind.ExecutionError), true)
	end,

	["an error in a cancellation hook does not stop the cancellation"] = function(expect, load)
		local reported = {}
		local Promise = load({
			task = setmetatable({
				spawn = function(callback, ...)
					if callback == error then
						table.insert(reported, (...))
						return
					end
					return task.spawn(callback, ...)
				end,
			}, { __index = task }),
		}).Promise
		local log = {}
		local promise = Promise.new(function(_, _, onCancel)
			onCancel(function()
				error("hook failed", 0)
			end)
			task.wait()
			table.insert(log, "never")
		end)
		promise:finally(function(status)
			table.insert(log, status)
		end)
		local child = promise:andThen(function() end)
		promise:cancel()
		task.wait(0.03)
		expect.equal(log, { "Cancelled" })
		expect.equal(child:getStatus(), "Cancelled")
		expect.equal(reported, { "hook failed" })
	end,

	["retry and retryWithDelay try again after an error"] = function(expect, load)
		local Promise = load().Promise
		local calls = 0
		local function flaky(fails)
			calls += 1
			if calls <= fails then
				error("flaky")
			end
			return Promise.resolve(calls)
		end
		expect.equal({ Promise.retry(flaky, 3, 2):awaitStatus() }, { "Resolved", 3 })
		calls = 0
		expect.equal({ Promise.retryWithDelay(flaky, 3, 0.01, 1):awaitStatus() }, { "Resolved", 2 })
		calls = 0
		local status, reason = Promise.retry(flaky, 1, 5):awaitStatus()
		expect.equal({ status, calls }, { "Rejected", 2 })
		expect.equal(string.find(tostring(reason), "flaky", 1, true) ~= nil, true)
	end,

	["a timeout says its seconds"] = function(expect, load)
		local Promise = load().Promise
		local _, reason = Promise.new(function() end):timeout(0.05):awaitStatus()
		expect.equal(string.find(tostring(reason), "Timeout of 0.05 seconds exceeded", 1, true) ~= nil, true)
	end,

	["resolve makes a settled promise, also of several values, nil and another promise"] = function(expect, load)
		local Promise = load().Promise
		local several = Promise.resolve(1, nil, 3, nil)
		expect.equal(several:getStatus(), "Resolved")
		expect.equal(select("#", several:expect()), 4)
		expect.equal({ several:expect() }, { 1, nil, 3 })
		expect.equal({ Promise.resolve():await() }, { true })
		local seen = {}
		Promise.resolve("a")
			:andThen(function(value)
				table.insert(seen, value)
				return Promise.resolve("b")
			end)
			:finally(function(status)
				table.insert(seen, status)
			end)
		expect.equal(seen, { "a", "Resolved" })
		several:cancel()
		expect.equal(several:getStatus(), "Resolved")

		local settle
		local inner = Promise.new(function(resolve)
			settle = resolve
		end)
		local outer = Promise.resolve(inner)
		expect.equal(outer:getStatus(), "Started")
		settle(5)
		expect.equal(outer:expect(), 5)
	end,

	["all and allSettled read what has resolved and wait for the others"] = function(expect, load)
		local Promise = load().Promise
		local settle
		local function pending()
			return Promise.new(function(resolve)
				settle = resolve
			end)
		end
		local all = Promise.all({ Promise.resolve(1, 9), pending(), Promise.resolve(nil), Promise.resolve(4) })
		expect.equal(all:getStatus(), "Started")
		settle(2)
		expect.equal(all:expect(), { 1, 2, nil, 4 })
		expect.equal(Promise.all({ Promise.resolve(1), Promise.resolve(2) }):expect(), { 1, 2 })
		expect.equal(Promise.some({ Promise.resolve(1), Promise.resolve(2), pending() }, 2):expect(), { 1, 2 })

		local settled = Promise.allSettled({ Promise.resolve(1), pending(), Promise.reject("no") })
		expect.equal(settled:getStatus(), "Started")
		settle(2)
		expect.equal(settled:expect(), { "Resolved", "Resolved", "Rejected" })
	end,

	["cancelling all cancels what waits behind a promise that has resolved"] = function(expect, load)
		local Promise = load().Promise
		for _, combine in { Promise.all, Promise.allSettled } do
			local cancelled = {}
			local function pending(name)
				return Promise.new(function(_, _, onCancel)
					onCancel(function()
						table.insert(cancelled, name)
					end)
				end)
			end
			combine({ Promise.resolve(1), pending("a"), Promise.resolve(2), pending("b") }):cancel()
			expect.equal(cancelled, { "a", "b" })
		end
		-- also when one rejects, or enough have resolved
		local left = {}
		local function other()
			return Promise.new(function(_, _, onCancel)
				onCancel(function()
					table.insert(left, 1)
				end)
			end)
		end
		local _, reason = Promise.all({ Promise.resolve(1), other(), Promise.reject("no") }):await()
		expect.equal(reason, "no")
		expect.equal(Promise.some({ Promise.resolve(1), other(), Promise.resolve(2), other() }, 2):expect(), { 1, 2 })
		expect.equal(#left, 3)
	end,

	["all chains to promises of another library"] = function(expect, load)
		local Promise, Other = load().Promise, load().Promise
		expect.equal(Promise.all({ Other.resolve(1), Promise.resolve(2) }):expect(), { 1, 2 })
		expect.equal(Promise.allSettled({ Other.resolve(1), Other.resolve(2) }):expect(), { "Resolved", "Resolved" })
		expect.equal(Promise.resolve(Other.resolve(3)):expect(), 3)
	end,
}
