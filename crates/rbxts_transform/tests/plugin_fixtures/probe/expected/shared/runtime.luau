-- Compiled from src/shared/runtime.ts
local function impl(b, a)
	return a + #b
end
local other = 1
return {
	impl = impl,
	other = other,
}
