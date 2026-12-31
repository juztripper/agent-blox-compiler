-- Compiled from src/shared/s2chains.ts
-- the expression hook (probe-exprcall) sees calls inside chains: before anything of the chain is compiled, or,
-- after a `?.` link, inside the nil check on its compiled base
local c1 = exprWrap(probeExprChain(1)).value
local c2 = maybeExprs and exprWrap(maybeExprs:probeExprM(2)).value
-- assignments the hook lowers itself: as a statement, or as a value
probeTarget.x = 1
probeTarget.x += 1
probeTarget.x = 2
local c3 = exprWrap(probeTarget.x)
-- asked once: declined by the expression hook, then the call hook compiles the call itself
local c4 = wrap(probeAskOnce(4))
return {
	c1 = c1,
	c2 = c2,
	c3 = c3,
	c4 = c4,
}
