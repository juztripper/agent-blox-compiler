-- Compiled from src/shared/deferred.ts
-- compile_call_with: a value the plugin builds in the second slot (here the third written argument, compiled there),
-- so its temporaries are named between the first and the last argument's, and the earlier values are bound to locals
-- as for a written argument with prereqs (`ensureTransformOrder`)
local d = probeDeferred(x or f(1), z or f(3), y or f(2))
local e = probeDeferred(f(4), z or f(6), f(5))
return {
	d = d,
	e = e,
}
