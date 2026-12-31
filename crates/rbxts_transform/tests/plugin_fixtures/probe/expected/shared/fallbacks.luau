-- Compiled from src/shared/fallbacks.ts
local seen = 0
local v1 = "void claimed"
local function f()
	print("probe: debugger")
	return seen
end
return {
	f = f,
	v1 = v1,
}
