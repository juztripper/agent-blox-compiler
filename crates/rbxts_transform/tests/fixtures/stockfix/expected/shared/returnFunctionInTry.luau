-- Compiled with roblox-ts v3.0.0
local TS = require(game:GetService("ReplicatedStorage"):WaitForChild("include"):WaitForChild("RuntimeLib"))
-- A function returned from a try statement. The search for the try statement around the `return` started at the returned
-- value, so roblox-ts took that function for the one that returns: the value was dropped, or read from nothing.
local function fromTry()
	local _exitType, _returns = TS.try(function()
		return TS.TRY_RETURN, table.pack(function()
			return 1
		end)
	end, function(e)
		return TS.TRY_RETURN, table.pack(nil)
	end)
	if _exitType then
		return unpack(_returns, 1, _returns.n)
	end
end
local function fromCatch()
	local _exitType, _returns = TS.try(function()
		error("x")
	end, function(e)
		return TS.TRY_RETURN, table.pack(function()
			return 2
		end)
	end)
	if _exitType then
		return unpack(_returns, 1, _returns.n)
	end
end
local function fromFinally()
	local _exitType, _returns = TS.try(function()
		error("x")
	end, nil, function()
		return TS.TRY_RETURN, table.pack(function()
			return 3
		end)
	end)
	if _exitType then
		return unpack(_returns, 1, _returns.n)
	end
end
local function beforeFinally(log)
	local _exitType, _returns = TS.try(function()
		return TS.TRY_RETURN, table.pack(function()
			return #log
		end)
	end, nil, function()
		table.insert(log, "finally")
	end)
	if _exitType then
		return unpack(_returns, 1, _returns.n)
	end
end
local function nested()
	local _exitType, _returns = TS.try(function()
		local _exitType_1, _returns_1 = TS.try(function()
			return TS.TRY_RETURN, table.pack(function()
				return 5
			end)
		end, nil, function() end)
		if _exitType_1 then
			return _exitType_1, _returns_1
		end
	end, function()
		return TS.TRY_RETURN, table.pack(function()
			return 0
		end)
	end)
	if _exitType then
		return unpack(_returns, 1, _returns.n)
	end
end
-- the inner try statement is in another function, whose body is the returned value
local function inReturned()
	local _exitType, _returns = TS.try(function()
		return TS.TRY_RETURN, table.pack(function()
			local _exitType_1, _returns_1 = TS.try(function()
				return TS.TRY_RETURN, table.pack(function()
					return 6
				end)
			end, function()
				return TS.TRY_RETURN, table.pack(function()
					return 0
				end)
			end)
			if _exitType_1 then
				return unpack(_returns_1, 1, _returns_1.n)
			end
		end)
	end, function()
		return TS.TRY_RETURN, table.pack(function()
			return function()
				return 0
			end
		end)
	end)
	if _exitType then
		return unpack(_returns, 1, _returns.n)
	end
end
-- this one is no try statement's: a plain `return`
local function arrowBody()
	local _exitType, _returns = TS.try(function()
		local make = function()
			return function()
				return 7
			end
		end
		return TS.TRY_RETURN, table.pack(make())
	end, function()
		return TS.TRY_RETURN, table.pack(function()
			return 0
		end)
	end)
	if _exitType then
		return unpack(_returns, 1, _returns.n)
	end
end
local function inLoop()
	for _, x in { 1, 2, 3 } do
		local _exitType, _returns = TS.try(function()
			if x == 2 then
				return TS.TRY_RETURN, table.pack(function()
					return x
				end)
			end
		end, function()
			return TS.TRY_BREAK
		end)
		if _exitType == TS.TRY_RETURN then
			return unpack(_returns, 1, _returns.n)
		elseif _exitType then
			break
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
