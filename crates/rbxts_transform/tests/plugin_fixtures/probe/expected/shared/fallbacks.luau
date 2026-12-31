-- Compiled with roblox-ts v3.0.0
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
