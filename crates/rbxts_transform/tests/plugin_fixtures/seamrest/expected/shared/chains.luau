-- Compiled from src/shared/chains.ts
-- Accesses and calls inside chains, offered to the expression hooks (probe-exprcall): before anything of the chain is
-- compiled (before the first `?.`), or inside the nil check on their compiled base.
local function lazyLink()
	local _probeAccB = exprWrap(getA2().probeAccB)
	return _probeAccB and _probeAccB.c
end
local function eagerLink()
	local _result = getA()
	return _result and exprWrap(_result.probeAccB).c
end
local function takenLink()
	local _result = getA()
	return _result and takenValue.c
end
local function elementLink()
	local _result = getA()
	return _result and exprWrap(_result.probeAccB).c
end
local function deepLink()
	local _result = getA()
	local _plain = _result and _result.plain
	return _plain and exprWrap(_plain.probeAccB).c
end
local function callInChain()
	local _result = getExprs()
	return _result and exprWrap(_result:probeExprM(next())).value
end
return {
	lazyLink = lazyLink,
	eagerLink = eagerLink,
	takenLink = takenLink,
	elementLink = elementLink,
	deepLink = deepLink,
	callInChain = callInChain,
}
