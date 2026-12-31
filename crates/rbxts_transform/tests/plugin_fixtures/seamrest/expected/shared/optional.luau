-- Compiled with roblox-ts v3.0.0
-- Optional method calls (`o?.m()`, `o.m?.()`, `o?.m?.()`) and non-method optional calls (`o?.f?.()`), claimed: the
-- receiver is evaluated once, and nothing of the call (its arguments, the claimed value) runs when the chain stops.
local function receiverOptional()
	local _result = getMarked()
	return _result and _result:probed(next())
end
local function methodOptional()
	local _result = getMaybeMethod()
	local _probeMethod = _result.probeMethod
	return _probeMethod and _result:probed(next())
end
local function bothOptional()
	local _result = getMaybeMaybeMethod()
	local _probeMethod = _result and _result.probeMethod
	return _probeMethod and _result:probed(next())
end
local function fnOptional()
	local _result = getHolder()
	local _fn
	if _result then
		local _self = _result
		_fn = _self.fn
	end
	return _fn and useRecv(_self, next())
end
local function selfOptional()
	local _result = getHolder()
	local _sf = _result and _result.sf
	return _sf and wrap(_sf(next()))
end
local function statementOptional()
	local _result = getMarked()
	if _result then
		_result:probed(next())
	end
end
return {
	receiverOptional = receiverOptional,
	methodOptional = methodOptional,
	bothOptional = bothOptional,
	fnOptional = fnOptional,
	selfOptional = selfOptional,
	statementOptional = statementOptional,
}
