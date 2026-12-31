-- Compiled from src/greet.ts
local function greet(name)
	return `hello {name}`
end
return {
	greet = greet,
}
