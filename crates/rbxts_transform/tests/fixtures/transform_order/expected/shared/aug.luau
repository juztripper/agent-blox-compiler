-- Compiled from src/shared/aug.ts
local function aug(v)
	return v.x + v.k
end
return {
	aug = aug,
}
