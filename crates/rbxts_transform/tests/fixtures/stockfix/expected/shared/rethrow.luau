-- Compiled from src/shared/rethrow.ts
local TS = require(game:GetService("ReplicatedStorage"):WaitForChild("include"):WaitForChild("RuntimeLib"))
-- What `catch` gets. Luau's `error` writes the position before a string or a number. roblox-ts let it do so each time a
-- value was thrown again, by `throw e` or by the runtime library, so the value that arrived was another one.
local function numbers()
	local caught = {}
	local count = 4
	for _, value in { 1, 2.5 } do
		local _success, e = pcall(function()
			error(value, 0)
		end)
		if not _success then
			table.insert(caught, e)
		end
	end
	local _success, e = pcall(function()
		error(count, 0)
	end)
	if not _success then
		table.insert(caught, e)
	end
	return caught
end
local function again()
	local first
	local _success, e = pcall(function()
		TS.try(function()
			local _success_1, e = pcall(function()
				error("boom")
			end)
			if not _success_1 then
				first = e
				error(e, 0)
			end
		end, nil, function()
			first = first
		end)
	end)
	if not _success then
		return e == first
	end
end
-- one that is known to be a text here is still the caught value
local raiseText
local function narrowed()
	local _success, e = pcall(function()
		local _success_1, e = pcall(function()
			raiseText("text")
		end)
		if not _success_1 then
			if type(e) == "string" then
				error(e, 0)
			end
		end
	end)
	if not _success then
		return e
	end
end
function raiseText(value)
	error(value, 0)
end
local function unknownValue()
	local function raise(value)
		error(value, 0)
	end
	local _success, e = pcall(function()
		raise("text")
	end)
	if not _success then
		return e
	end
end
local function awaited()
	local caught = {}
	for _, reason in { "not found", 5 } do
		local _success, e = pcall(function()
			TS.await(TS.Promise.reject(reason))
		end)
		if not _success then
			table.insert(caught, e)
		end
		local _success_1, e = pcall(function()
			TS.await(TS.async(function()
				TS.await(TS.Promise.reject(reason))
			end)())
		end)
		if not _success_1 then
			table.insert(caught, e)
		end
		local _success_2, e = pcall(function()
			TS.Promise.reject(reason):expect()
		end)
		if not _success_2 then
			table.insert(caught, e)
		end
	end
	return caught
end
local awaited = TS.async(awaited)
local function generator()
	local function failing(value)
		return TS.makeGenerator(function(_yield)
			_yield(1)
			error(value, 0)
		end)
	end
	local iterator = failing("text")
	iterator.next()
	local _success, e = pcall(function()
		iterator.next()
	end)
	if not _success then
		return e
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
