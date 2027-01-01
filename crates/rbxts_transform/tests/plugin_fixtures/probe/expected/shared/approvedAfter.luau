-- Compiled from src/shared/approvedAfter.ts
local _hoisted = 4
-- a seam temporary made first: the name is not approved afterwards
local function h()
	local c = _hoisted
	return c + 5
end
return {
	h = h,
}
