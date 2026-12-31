-- Compiled with roblox-ts v3.0.0
local TS = require(game:GetService("ReplicatedStorage"):WaitForChild("include"):WaitForChild("RuntimeLib"))
-- A catch variable whose name Luau keeps for itself, or that hides a global the compiled code calls. roblox-ts wrote
-- the name as it was: `throw error` called the caught value, and `catch (end)` crashed the compiler.
local codeOf = function(value)
	return value.code
end
local function fail(code)
	error({
		code = code,
	})
end
-- `throw` is `error(…)`
local function rethrow()
	local _exitType, _returns = TS.try(function()
		TS.try(function()
			fail(1)
		end, function(_error)
			error(_error, 0)
		end)
	end, function(e)
		return TS.TRY_RETURN, table.pack(codeOf(e))
	end)
	if _exitType then
		return unpack(_returns, 1, _returns.n)
	end
end
-- macros use `table`, `string` and `unpack`
local function macros()
	local log = {}
	TS.try(function()
		fail(2)
	end, function(_table)
		table.insert(log, `table {codeOf(_table)}`)
	end)
	TS.try(function()
		fail(3)
	end, function(_string)
		table.insert(log, string.upper(`string {codeOf(_string)}`))
	end)
	return log
end
-- the compiled code calls `tonumber` for a numeric key that it doesn't know
local function digit(index)
	local _exitType, _returns = TS.try(function()
		fail(20)
	end, function(_tonumber)
		local _exp = codeOf(_tonumber)
		local _index = tonumber(index)
		return TS.TRY_RETURN, table.pack(`{_exp} {if _index ~= nil and (index == "0" or string.match(index, "^[1-9]%d*$") ~= nil) and _index >= 0 and _index % 1 == 0 and _index < #"abc" then string.sub("abc", _index + 1, _index + 1) else nil}`)
	end)
	if _exitType then
		return unpack(_returns, 1, _returns.n)
	end
end
local function keywords()
	local codes = {}
	TS.try(function()
		fail(4)
	end, function(_end)
		table.insert(codes, codeOf(_end))
	end)
	TS.try(function()
		fail(5)
	end, function(_e)
		table.insert(codes, codeOf(_e))
	end)
	TS.try(function()
		fail(6)
	end, function(_error)
		table.insert(codes, codeOf(_error))
	end)
	TS.try(function()
		fail(7)
	end, function(_t)
		table.insert(codes, codeOf(_t))
	end)
	return codes
end
-- written, captured and named by a shorthand property, which keeps its key
local function uses()
	local _exitType, _returns = TS.try(function()
		fail(8)
	end, function(_error)
		local read = function()
			return _error
		end
		local before = {
			error = _error,
		}
		_error = {
			code = 9,
		}
		return TS.TRY_RETURN, table.pack({ codeOf(before.error), codeOf(read()) })
	end)
	if _exitType then
		return unpack(_returns, 1, _returns.n)
	end
end
-- next to names that a temporary could take, and nested
local function nested()
	local _error = 10
	local _exitType, _returns = TS.try(function()
		fail(11)
	end, function(_error_2)
		local _error_1 = 12
		local _exitType_1, _returns_1 = TS.try(function()
			fail(13)
		end, function(_error_3)
			return TS.TRY_RETURN, table.pack({ codeOf(_error_3), _error, _error_1 })
		end, function()
			if codeOf(_error_2) ~= 11 then
				return TS.TRY_RETURN, table.pack("the outer variable was lost")
			end
		end)
		if _exitType_1 then
			return _exitType_1, _returns_1
		end
	end)
	if _exitType then
		return unpack(_returns, 1, _returns.n)
	end
end
-- a name of the program's own stays
local function ordinary()
	local _exitType, _returns = TS.try(function()
		fail(14)
	end, function(err)
		return TS.TRY_RETURN, table.pack(codeOf(err))
	end)
	if _exitType then
		return unpack(_returns, 1, _returns.n)
	end
end
return {
	rethrow = rethrow,
	macros = macros,
	digit = digit,
	keywords = keywords,
	uses = uses,
	nested = nested,
	ordinary = ordinary,
}
