-- Compiled from src/util/describe.ts
local function describe(shape)
	return `{shape.kind}:{shape.size}`
end
return {
	describe = describe,
}
