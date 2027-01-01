-- Compiled from src/shared/catchNames.ts
local TS = require(game:GetService("ReplicatedStorage"):WaitForChild("include"):WaitForChild("RuntimeLib"))
-- A catch variable whose name Luau keeps for itself, or that hides a global the compiled code calls. roblox-ts wrote
-- the name as it was: `throw error` called the caught value, and `catch (end)` crashed the compiler.
local function codeOf(value)
	return value.code
end
local function fail(code)
	error({
		code = code,
	})
end
-- `throw` is `error(…)`
local function rethrow()
	local _success, e = pcall(function()
		local _success_1, _error = pcall(function()
			fail(1)
		end)
		if not _success_1 then
			error(_error, 0)
		end
	end)
	if not _success then
		return codeOf(e)
	end
end
-- macros use `table`, `string` and `unpack`
local function macros()
	local log = {}
	local _success, _table = pcall(function()
		fail(2)
	end)
	if not _success then
		table.insert(log, `table {codeOf(_table)}`)
	end
	local _success_1, _string = pcall(function()
		fail(3)
	end)
	if not _success_1 then
		table.insert(log, string.upper(`string {codeOf(_string)}`))
	end
	return log
end
-- the compiled code calls `tonumber` for a numeric key that it doesn't know
local function digit(index)
	local _success, _tonumber = pcall(function()
		fail(20)
	end)
	if not _success then
		local _exp = codeOf(_tonumber)
		local _index = tonumber(index)
		return `{_exp} {if _index ~= nil and (index == "0" or string.match(index, "^[1-9]%d*$") ~= nil) and _index >= 0 and _index % 1 == 0 and _index < #"abc" then string.sub("abc", _index + 1, _index + 1) else nil}`
	end
end
local function keywords()
	local codes = {}
	local _success, _end = pcall(function()
		fail(4)
	end)
	if not _success then
		table.insert(codes, codeOf(_end))
	end
	local _success_1, _e = pcall(function()
		fail(5)
	end)
	if not _success_1 then
		table.insert(codes, codeOf(_e))
	end
	local _success_2, _name = pcall(function()
		fail(6)
	end)
	if not _success_2 then
		table.insert(codes, codeOf(_name))
	end
	local _success_3, _t = pcall(function()
		fail(7)
	end)
	if not _success_3 then
		table.insert(codes, codeOf(_t))
	end
	return codes
end
-- written, captured and named by a shorthand property, which keeps its key
local function uses()
	local _success, _error = pcall(function()
		fail(8)
	end)
	if not _success then
		local function read()
			return _error
		end
		local before = {
			error = _error,
		}
		_error = {
			code = 9,
		}
		return { codeOf(before.error), codeOf(read()) }
	end
end
-- next to names that a temporary could take, and nested
local function nested()
	local _error = 10
	local _success, _error_2 = pcall(function()
		fail(11)
	end)
	if not _success then
		local _error_1 = 12
		local _exitType, _returns = TS.try(function()
			fail(13)
		end, function(_error_3)
			return TS.TRY_RETURN, { codeOf(_error_3), _error, _error_1 }
		end, function()
			if codeOf(_error_2) ~= 11 then
				return TS.TRY_RETURN, "the outer variable was lost"
			end
		end)
		if _exitType then
			return _returns
		end
	end
end
-- a name of the program's own stays
local function ordinary()
	local _success, err = pcall(function()
		fail(14)
	end)
	if not _success then
		return codeOf(err)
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
