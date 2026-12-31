-- Compiled from src/shared/selfcalls.ts
-- compile_expr of the claimed call itself: lowered as roblox-ts lowers it, on the receiver already compiled
local n = 0
local s1 = wrap(getChain():s(sideEffect()))
local s2 = maybeChain
if s2 then
	local _fn = s2.s
	n += 1
	s2 = wrap(_fn(s2, n))
end
local s3 = wrap(getChain().inner:s(2))
local s4 = probeSelf and wrap(probeSelf(3))
local s5 = wrap(probeSelf(4))
return {
	s1 = s1,
	s2 = s2,
	s3 = s3,
	s4 = s4,
	s5 = s5,
}
