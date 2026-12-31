-- Compiled with roblox-ts v3.0.0
local TS = require(game:GetService("ReplicatedStorage"):WaitForChild("include"):WaitForChild("RuntimeLib"))
-- What `catch` gets. Luau's `error` writes the position before a string or a number. roblox-ts let it do so each time a
-- value was thrown again, by `throw e` or by the runtime library, so the value that arrived was another one.
local function numbers()
	local caught = {}
	local count = 4
	for _, value in { 1, 2.5 } do
		TS.try(function()
			error(value, 0)
		end, function(e)
			table.insert(caught, e)
		end)
	end
	TS.try(function()
		error(count, 0)
	end, function(e)
		table.insert(caught, e)
	end)
	return caught
end
local function again()
	local first
	local _exitType, _returns = TS.try(function()
		TS.try(function()
			TS.try(function()
				error("boom")
			end, function(e)
				first = e
				error(e, 0)
			end)
		end, nil, function()
			first = first
		end)
	end, function(e)
		return TS.TRY_RETURN, table.pack(e == first)
	end)
	if _exitType then
		return unpack(_returns, 1, _returns.n)
	end
end
-- one that is known to be a text here is still the caught value
local raiseText
local function narrowed()
	local _exitType, _returns = TS.try(function()
		TS.try(function()
			raiseText("text")
		end, function(e)
			if type(e) == "string" then
				error(e, 0)
			end
		end)
	end, function(e)
		return TS.TRY_RETURN, table.pack(e)
	end)
	if _exitType then
		return unpack(_returns, 1, _returns.n)
	end
end
raiseText = function(value)
	error(value, 0)
end
local function unknownValue()
	local raise = function(value)
		error(value, 0)
	end
	local _exitType, _returns = TS.try(function()
		raise("text")
	end, function(e)
		return TS.TRY_RETURN, table.pack(e)
	end)
	if _exitType then
		return unpack(_returns, 1, _returns.n)
	end
end
local awaited = TS.async(function()
	local caught = {}
	for _, reason in { "not found", 5 } do
		TS.try(function()
			TS.await(TS.Promise.reject(reason))
		end, function(e)
			table.insert(caught, e)
		end)
		TS.try(function()
			TS.await(TS.async(function()
				TS.await(TS.Promise.reject(reason))
			end)())
		end, function(e)
			table.insert(caught, e)
		end)
		TS.try(function()
			TS.Promise.reject(reason):expect()
		end, function(e)
			table.insert(caught, e)
		end)
	end
	return caught
end)
local function generator()
	local function failing(value)
		return TS.makeGenerator(function(_yield)
			_yield(1)
			error(value, 0)
		end)
	end
	local iterator = failing("text")
	iterator.next()
	local _exitType, _returns = TS.try(function()
		iterator.next()
	end, function(e)
		return TS.TRY_RETURN, table.pack(e)
	end)
	if _exitType then
		return unpack(_returns, 1, _returns.n)
	end
end
return {
	numbers = numbers,
	again = again,
	narrowed = narrowed,
	unknownValue = unknownValue,
	awaited = awaited,
	generator = generator,
}
