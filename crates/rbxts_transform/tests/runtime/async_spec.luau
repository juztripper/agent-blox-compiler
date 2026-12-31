-- `TS.async` and `TS.await`: what an unhandled error says, and what a call costs in behaviour.
local task = require("@lune/task")

-- The parts are in the text, in this order.
local function hasInOrder(text: string, parts: { string })
	local from = 1
	for _, part in parts do
		local _, last = string.find(text, part, from, true)
		if not last then
			error(`{string.format("%q", part)} is missing or too early in:\n{text}`, 2)
		end
		from = last + 1
	end
end

return {
	["an unhandled error says where it was thrown, and where it was awaited"] = function(_, load, warnings)
		local TS = load()
		local function deep()
			error("boom")
		end
		local first = TS.async(function()
			deep()
		end)
		local second = TS.async(function()
			TS.await(TS.Promise.delay(0))
			TS.await(first())
		end)
		second()
		while #warnings == 0 do
			task.wait()
		end
		hasInOrder(warnings[1], {
			"Unhandled Promise rejection:",
			": boom",
			"function deep",
			"Awaited at:",
			"async_spec",
			"Promise created at:",
			"async_spec",
		})
	end,

	["the stack trace of a long chain of awaits ends somewhere"] = function(expect, load, warnings)
		local TS = load()
		local chain
		chain = TS.async(function(n)
			if n == 0 then
				error("boom")
			end
			TS.await(chain(n - 1))
		end)
		chain(60)
		while #warnings == 0 do
			task.wait()
		end
		hasInOrder(warnings[1], { "boom", "Awaited at:", "Promise created at:" })
		expect.equal(#warnings[1] < 20000, true)
	end,

	["an unhandled table shows its fields"] = function(expect, load, warnings)
		local TS = load()
		TS.async(function()
			error({ message = "not found" })
		end)()
		while #warnings == 0 do
			task.wait()
		end
		TS.async(function()
			error(setmetatable({}, {
				__tostring = function()
					return "custom"
				end,
			}))
		end)()
		while #warnings < 2 do
			task.wait()
		end
		hasInOrder(warnings[1], { '{ message = "not found" }', "async_spec" })
		hasInOrder(warnings[2], { "custom" })
		expect.equal(#warnings, 2)
	end,

	["an awaited rejection without an error says where its promise was made"] = function(_, load, warnings)
		local TS = load()
		TS.async(function()
			TS.await(TS.Promise.reject("nope"))
		end)()
		while #warnings == 0 do
			task.wait()
		end
		hasInOrder(warnings[1], { "nope", "Promise created at:", "Awaited at:", "Promise created at:" })
	end,

	["a handled error warns nothing, and is the same value"] = function(expect, load, warnings)
		local TS = load()
		local reason = { code = 1 }
		local fail = TS.async(function()
			error(reason)
		end)
		local caught
		local call = TS.async(function()
			TS.try(function()
				TS.await(fail())
			end, function(e)
				caught = e
			end)
			return "done", "dropped"
		end)
		expect.equal({ call():awaitStatus() }, { "Resolved", "done" })
		expect.equal(caught == reason, true)
		task.wait(0.03)
		expect.equal(#warnings, 0)
	end,

	["awaiting a cancelled promise says which one"] = function(expect, load)
		local TS = load()
		local promise = TS.Promise.new(function() end)
		promise:cancel()
		local message = expect.throws(function()
			TS.await(promise)
		end, "The awaited Promise was cancelled")
		hasInOrder(message, { "async_spec", "created at:", "async_spec" })
	end,

	["passes all arguments"] = function(expect, load)
		local TS = load()
		local count = TS.async(function(...)
			return select("#", ...)
		end)
		expect.equal(TS.await(count(nil, 2, nil)), 3)
	end,

	["a returned promise is followed, and cancelled with its function"] = function(expect, load)
		local TS = load()
		local inner = TS.Promise.new(function() end)
		local outer = TS.async(function()
			return inner
		end)()
		expect.equal(outer:getStatus(), "Started")
		outer:cancel()
		expect.equal(inner:getStatus(), "Cancelled")
		expect.equal(
			TS.await(TS.async(function()
				return TS.Promise.resolve(5)
			end)()),
			5
		)
	end,

	["an async function that cancels itself stops at its next wait"] = function(expect, load)
		local TS = load()
		local log = {}
		local promise
		promise = TS.async(function()
			TS.await(TS.Promise.delay(0))
			promise:cancel()
			table.insert(log, "after")
			TS.await(TS.Promise.delay(0))
			table.insert(log, "never")
		end)()
		task.wait(0.06)
		expect.equal(log, { "after" })
		expect.equal(promise:getStatus(), "Cancelled")
	end,

	["threads that await one promise go on in their order, before later handlers"] = function(expect, load)
		local TS = load()
		local settle
		local shared = TS.Promise.new(function(resolve)
			settle = resolve
		end)
		local log = {}
		for i = 1, 3 do
			TS.async(function()
				table.insert(log, i * TS.await(shared))
			end)()
		end
		shared:finally(function()
			table.insert(log, "finally")
		end)
		settle(10)
		expect.equal(log, { 10, 20, 30, "finally" })
	end,

	["a cancelled delay does not resolve"] = function(expect, load)
		local TS = load()
		local delay = TS.Promise.delay(0.01)
		delay:cancel()
		task.wait(0.05)
		expect.equal(delay:getStatus(), "Cancelled")
		local early = os.clock()
		local waited = TS.await(TS.Promise.delay(0.02))
		expect.equal(waited >= 0.02 and os.clock() - early >= 0.02, true)
		for _, odd in { 0 / 0, math.huge, -5 } do
			expect.equal(TS.await(TS.Promise.delay(odd)) < 1, true)
		end
	end,
}
