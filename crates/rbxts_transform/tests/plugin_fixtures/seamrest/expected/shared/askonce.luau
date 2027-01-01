-- Compiled from src/shared/askonce.ts
-- Declined by the expression hook (probe-exprcall), then claimed by the call hook, which compiles the node itself:
-- the expression hook is asked once per node.
local function plain()
	return wrap(probeAskOnce(next()))
end
local function inChain()
	local _result = getAskOnce()
	return _result and wrap(_result:probeAskOnceM(next()))
end
local function construct()
	return wrap(probeAskOnceNew.new(next()))
end
return {
	plain = plain,
	inChain = inChain,
	construct = construct,
}
