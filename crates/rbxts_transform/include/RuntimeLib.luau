--!strict

local Promise = require(script.Parent.Promise)

local RunService = game:GetService("RunService")

-- Errors that pass through here are thrown again with level 0: with another, Luau writes this file's position before
-- the message each time, and before a string that is a value for the one who catches it.
local OUTPUT_PREFIX = "roblox-ts: "
local NODE_MODULES = "node_modules"
local DEFAULT_SCOPE = "@rbxts"

local TS = {}

TS.Promise = Promise

-- re-execution creates a fresh TS table, but preserves the runtime's ModuleScript identity
TS.__runtimeScript = script

local function isPlugin(context)
	return RunService:IsStudio() and context:FindFirstAncestorWhichIsA("Plugin") ~= nil
end

function TS.getModule(context, scope, moduleName)
	-- legacy call signature
	if moduleName == nil then
		moduleName = scope
		scope = DEFAULT_SCOPE
	end

	-- ensure modules have fully replicated
	if RunService:IsRunning() and RunService:IsClient() and not isPlugin(context) and not game:IsLoaded() then
		game.Loaded:Wait()
	end

	local object = context
	repeat
		local nodeModulesFolder = object:FindFirstChild(NODE_MODULES)
		if nodeModulesFolder then
			local scopeFolder = nodeModulesFolder:FindFirstChild(scope)
			if scopeFolder then
				local module = scopeFolder:FindFirstChild(moduleName)
				if module then
					return module
				end
			end
		end
		object = object.Parent
	until object == nil

	error(`{OUTPUT_PREFIX}Could not find module: {scope}/{moduleName}\nImported by {context:GetFullName()}`, 2)
end

-- the module that each script is importing right now
local currentlyLoading = {}
local registeredLibraries = {}
local loadedModules = {}

function TS.import(context, module, ...)
	for i = 1, select("#", ...) do
		module = module:WaitForChild((select(i, ...)))
	end

	if module.ClassName ~= "ModuleScript" then
		error(
			`{OUTPUT_PREFIX}Failed to import! Expected ModuleScript, got {module.ClassName}: {module:GetFullName()}`
				.. `\nImported by {context:GetFullName()}`,
			2
		)
	end

	-- nothing that a loaded module imports, now or later, can be a circular import of it
	if loadedModules[module] then
		return require(module) :: any
	end

	if not registeredLibraries[module] then
		local registeredBy = _G[module]
		if registeredBy ~= nil and (type(registeredBy) ~= "table" or registeredBy.__runtimeScript ~= script) then
			error(
				OUTPUT_PREFIX
				.. "Invalid module access! Do you have multiple TS runtimes trying to import this? "
				.. module:GetFullName(),
				2
			)
		end

		_G[module] = TS
		registeredLibraries[module] = true -- register as already loaded for subsequent calls
	end

	currentlyLoading[context] = module

	-- follow what `module` is importing, and what that is importing, back to `module`
	local chain = module.Name
	local current = currentlyLoading[module]
	while current do
		chain ..= "  ⇒ " .. current.Name
		if current == module then
			currentlyLoading[context] = nil
			error(OUTPUT_PREFIX .. "Failed to import! Detected a circular dependency chain: " .. chain, 2)
		end
		current = currentlyLoading[current]
	end

	local success, data = pcall(require :: any, module)

	-- another thread of the script can have started an import since
	if currentlyLoading[context] == module then
		currentlyLoading[context] = nil
	end

	if not success then
		-- the engine says only "Requested module experienced an error while loading", here and in each module above
		if type(data) == "string" and string.sub(data, 1, #OUTPUT_PREFIX) ~= OUTPUT_PREFIX then
			data = `{OUTPUT_PREFIX}Failed to import {module:GetFullName()}: {data}\nImported by {context:GetFullName()}`
		end
		error(data, 0)
	end

	loadedModules[module] = true
	return data
end

function TS.instanceof(obj, class)
	-- custom Class.instanceof() check
	if type(class) == "table" and type(class.instanceof) == "function" then
		return class.instanceof(obj)
	end

	-- An instance has its class as the metatable, and a class the metatable `{ __index = parent }`. Tables from Luau
	-- code can have other ones, even some that lead back to themselves, so there is an end to it.
	if type(obj) == "table" and class ~= nil then
		local current = getmetatable(obj)
		for _ = 1, 100 do
			if current == class then
				return true
			end
			local metatable = getmetatable(current)
			if type(metatable) ~= "table" then
				return false
			end
			current = metatable.__index
		end
	end

	return false
end

function TS.async(callback)
	return function(...)
		return Promise._async(callback, ...)
	end
end

function TS.await(promise)
	if not Promise.is(promise) then
		return promise
	end

	local status, value = promise:awaitStatus()
	if status == Promise.Status.Resolved then
		return value
	elseif status == Promise.Status.Rejected then
		return Promise._throwRejection(promise, value)
	else
		error(`The awaited Promise was cancelled. It was created at:\n\n{promise._source}`, 2)
	end
end

local SIGN = 2 ^ 31
local COMPLEMENT = 2 ^ 32
local function bit_sign(num)
	-- Restores the sign after an unsigned conversion according to 2s complement.
	if bit32.btest(num, SIGN) then
		return num - COMPLEMENT
	else
		return num
	end
end

-- for packages compiled by old versions of roblox-ts; `>>` is `bit32.arshift` now
function TS.bit_lrsh(a, b)
	return bit_sign(bit32.arshift(a, b))
end

TS.TRY_RETURN = 1
TS.TRY_BREAK = 2
TS.TRY_CONTINUE = 3

-- The `finally` blocks that each thread is inside of, innermost first: `{ run, outer }`. When a thread is closed (its
-- promise is cancelled, or a loop leaves its generator early), they run without it. The weak values keep no thread
-- alive: an entry lives in the call of `TS.try` that made it.
local cleanups = setmetatable({}, { __mode = "kv" })

-- Closes a thread that waits, and returns the first of its `finally` blocks for `runCleanups`.
local function closeThread(thread)
	local cleanup = cleanups[thread]
	cleanups[thread] = nil
	coroutine.close(thread)
	return cleanup
end

local function runCleanups(cleanup)
	local success, message = true, nil
	while cleanup do
		local ok, result = pcall(cleanup.run)
		if not ok then
			success, message = false, result
		end
		cleanup = cleanup.outer
	end
	if not success then
		error(message, 0)
	end
end

function Promise._closeThread(thread)
	local cleanup = closeThread(thread)
	if cleanup then
		task.spawn(runCleanups, cleanup)
	end
end

function TS.try(try, catch, finally)
	local thread, cleanup
	if finally then
		thread = coroutine.running()
		cleanup = { run = finally, outer = cleanups[thread] }
		cleanups[thread] = cleanup
	end

	-- execute try
	local trySuccess, exitTypeOrTryError, returns = pcall(try)
	local exitType, tryError
	if trySuccess then
		exitType = exitTypeOrTryError
	else
		tryError = exitTypeOrTryError
	end

	local catchSuccess = true
	local catchError

	-- if try block failed, and catch block exists, execute catch
	if not trySuccess and catch then
		local newExitTypeOrCatchError, newReturns
		catchSuccess, newExitTypeOrCatchError, newReturns = pcall(catch, tryError)
		local newExitType
		if catchSuccess then
			newExitType = newExitTypeOrCatchError
		else
			catchError = newExitTypeOrCatchError
		end

		if newExitType then
			exitType, returns = newExitType, newReturns
		end
	end

	-- execute finally
	if finally then
		cleanups[thread] = cleanup.outer
		local newExitType, newReturns = finally()
		if newExitType then
			exitType, returns = newExitType, newReturns
		end
	end

	-- if exit type is a control flow, do not rethrow errors
	if exitType ~= TS.TRY_RETURN and exitType ~= TS.TRY_BREAK and exitType ~= TS.TRY_CONTINUE then
		-- if catch block threw an error, rethrow it
		if not catchSuccess then
			error(catchError, 0)
		end

		-- if try block threw an error and there was no catch block, rethrow it
		if not trySuccess and not catch then
			error(tryError, 0)
		end
	end

	return exitType, returns
end

local GENERATOR_RUNNING = OUTPUT_PREFIX .. "This generator is already running: its last next() has not returned yet"

-- `body` gets the function that yields a value. A body that waits for something else, as task.wait does, makes the
-- caller of next() wait too, until the body yields, returns or throws.
function TS.makeGenerator(body)
	local closed = false
	local result -- what the body gave for the current next()
	local failed = false
	local consumer -- the thread in next() while the body waits for something else

	local function give(value, done)
		result = { value = value, done = done }
		if consumer then
			if coroutine.status(consumer) == "suspended" then
				task.defer(consumer)
			else -- it was cancelled
				consumer, result = nil, nil
			end
		end
	end

	local function yield(value)
		if closed then -- in a `finally` block
			return nil
		end
		give(value, false)
		return coroutine.yield()
	end

	local thread = coroutine.create(function()
		local success, value = pcall(body, yield)
		failed = not success
		give(value, true)
	end)

	return {
		next = function(value)
			if consumer then
				if coroutine.status(consumer) ~= "dead" then
					error(GENERATOR_RUNNING, 2)
				end
				-- it was cancelled, but the body is still at its value
			else
				local status = coroutine.status(thread)
				if status == "dead" then
					return { done = true }
				elseif status ~= "suspended" then
					error(GENERATOR_RUNNING, 2)
				end
				local success, message = coroutine.resume(thread, value) -- also `nil`: it is what the `yield` gives
				if not success then -- too many generators inside each other
					error(message, 0)
				end
			end

			if not result then
				consumer = coroutine.running()
				coroutine.yield()
			end
			consumer = nil

			local current = result
			result = nil
			if failed then
				failed = false
				error(current.value, 0)
			end
			return current
		end,

		-- see TS.close
		["return"] = function()
			if consumer or coroutine.status(thread) ~= "suspended" then
				return
			end
			closed = true
			runCleanups(closeThread(thread))
		end,
	}
end

-- A loop leaves a generator before its end, and the function with these values if there are any.
function TS.close(iterator, ...)
	local close = iterator["return"]
	if close then
		close(iterator)
	end
	return ...
end

-- `yield*`: every value of `iterator`, and what it returns.
function TS.yieldAll(yield, iterator)
	local waiting = false
	local _, returned = TS.try(function()
		local next, input = iterator.next, nil
		while true do
			local result = next(input)
			if result.done then
				return TS.TRY_RETURN, result.value
			end
			waiting = true
			input = yield(result.value)
			waiting = false
		end
	end, nil, function()
		if waiting then -- the generator around it is closed
			TS.close(iterator)
		end
	end)
	return returned
end

-- for packages compiled by roblox-ts, whose generators call coroutine.yield themselves
function TS.generator(callback)
	local co = coroutine.create(callback)
	return {
		next = function(...)
			if coroutine.status(co) == "dead" then
				return { done = true }
			else
				local success, value = coroutine.resume(co, ...)
				if success == false then
					error(value, 0)
				end
				return {
					value = value,
					done = coroutine.status(co) == "dead",
				}
			end
		end,
	}
end

setmetatable(TS, {
	__index = function(_, name)
		error(
			`{OUTPUT_PREFIX}This runtime library has no "{name}", which the code that asks for it needs.\n`
				.. "Suggestion: Build the project again. If this is in a package, it was built by another version of the "
				.. "compiler: update it.",
			2
		)
	end,
})

return TS
