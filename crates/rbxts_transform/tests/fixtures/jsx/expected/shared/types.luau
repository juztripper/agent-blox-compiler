-- Compiled from src/shared/types.tsx
-- Hand-written JSX fixture: a React import used only as a type is still elided in a .tsx file without JSX.
local function describe(element)
	return element.tag
end
return {
	describe = describe,
}
