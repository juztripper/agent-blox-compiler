-- Compiled from src/shared/returnFunctionInTry.ts
local TS = require(game:GetService("ReplicatedStorage"):WaitForChild("include"):WaitForChild("RuntimeLib"))
-- A function returned from a try statement. The search for the try statement around the `return` started at the returned
-- value, so roblox-ts took that function for the one that returns: the value was dropped, or read from nothing.
local function fromTry()
	local _success, _result = pcall(function()
		return function()
			return 1
		end
	end)
	if not _success then
		return nil
	end
	return _result
end
local function fromCatch()
	local _success = pcall(function()
		error("x")
	end)
	if not _success then
		return function()
			return 2
		end
	end
end
local function fromFinally()
	local _exitType, _returns = TS.try(function()
		error("x")
	end, nil, function()
		return TS.TRY_RETURN, function()
			return 3
		end
	end)
	if _exitType then
		return _returns
	end
end
local function beforeFinally(log)
	local _exitType, _returns = TS.try(function()
		return TS.TRY_RETURN, function()
			return #log
		end
	end, nil, function()
		table.insert(log, "finally")
	end)
	if _exitType then
		return _returns
	end
end
local function nested()
	local _success, _result = pcall(function()
		local _exitType, _returns = TS.try(function()
			return TS.TRY_RETURN, function()
				return 5
			end
		end, nil, function() end)
		if _exitType then
			return _returns
		end
	end)
	if not _success then
		return function()
			return 0
		end
	end
	return _result
end
-- the inner try statement is in another function, whose body is the returned value
local function inReturned()
	local _success, _result = pcall(function()
		return function()
			local _success_1, _result_1 = pcall(function()
				return function()
					return 6
				end
			end)
			if not _success_1 then
				return function()
					return 0
				end
			end
			return _result_1
		end
	end)
	if not _success then
		return function()
			return function()
				return 0
			end
		end
	end
	return _result
end
-- this one is no try statement's: a plain `return`
local function arrowBody()
	local _success, _result = pcall(function()
		local function make()
			return function()
				return 7
			end
		end
		return make()
	end)
	if not _success then
		return function()
			return 0
		end
	end
	return _result
end
local function inLoop()
	for _, x in { 1, 2, 3 } do
		local _success, _exitType, _returns = pcall(function()
			if x == 2 then
				return TS.TRY_RETURN, function()
					return x
				end
			end
		end)
		if not _success then
			break
		elseif _exitType then
			return _returns
		end
	end
	return function()
		return 0
	end
end
return {
	fromTry = fromTry,
	fromCatch = fromCatch,
	fromFinally = fromFinally,
	beforeFinally = beforeFinally,
	nested = nested,
	inReturned = inReturned,
	arrowBody = arrowBody,
	inLoop = inLoop,
}
