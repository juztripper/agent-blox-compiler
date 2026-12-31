-- Compiled from src/shared/receivers.ts
local r1 = marked:probed(1)
local r2 = maybeMarked and maybeMarked:probed(2)
local r3 = unmarked:probeMethod(3)
local c1 = callable(4, 1)
return {
	r1 = r1,
	r2 = r2,
	r3 = r3,
	c1 = c1,
}
