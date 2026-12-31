-- Runs the stockfix fixture's expected outputs (`expected/shared/<module>.luau`) with Lune and checks each call
-- against the value JavaScript gives for the TypeScript source (`runtime/<module>.luau`: the module's ambient
-- functions and its calls). Also checks that no module writes a global. Run from the fixture directory:
--     lune run runtime/check.luau
-- Prints `ok <calls>` and exits 0, or prints every failure and exits 1.
local fs = require("@lune/fs")
local luau = require("@lune/luau")
local process = require("@lune/process")

local modules = {}
local written = {}
local ambients = {}

local runtime = require("../../../runtime/load")
local TS = runtime.load("../../../include")

local function loadModule(name: string)
	if modules[name] then
		return modules[name]
	end
	local source = fs.readFile(`expected/shared/{name}.luau`)
	source = source:gsub("local TS = require%b()\n", "local TS = _TS\n")
	local environment: any = {}
	environment._TS = setmetatable({
		import = function(_, _, ...)
			local path = { ... }
			return loadModule(path[#path])
		end,
	}, { __index = TS })
	environment.script = {}
	for key, value in ambients[name] or {} do
		environment[key] = value
	end
	modules[name], written[name] = runtime.run(name, source, environment)
	return modules[name]
end

local function show(value: any): string
	if type(value) == "string" then
		return string.format("%q", value)
	elseif type(value) ~= "table" then
		return tostring(value)
	end
	local parts = {}
	for k, v in value do
		table.insert(parts, `[{show(k)}] = {show(v)}`)
	end
	table.sort(parts)
	return "{ " .. table.concat(parts, ", ") .. " }"
end

local function equal(a: any, b: any): boolean
	if type(a) ~= "table" or type(b) ~= "table" then
		return a == b
	end
	for k, v in a do
		if not equal(v, b[k]) then
			return false
		end
	end
	for k in b do
		if a[k] == nil then
			return false
		end
	end
	return true
end

local failures = {}
local count = 0
local files = fs.readDir("runtime")
table.sort(files)
local suites = {}
for _, file in files do
	if file ~= "check.luau" and file:match("%.luau$") then
		local suite = luau.load(fs.readFile("runtime/" .. file), { debugName = file })()
		suites[file:gsub("%.luau$", "")] = suite
		ambients[file:gsub("%.luau$", "")] = suite.ambient
	end
end
local names = {}
for name in suites do
	table.insert(names, name)
end
table.sort(names)
for _, name in names do
	for _, case in suites[name].calls do
		count += 1
		local label = `{name}.{case.call}{case.label or "()"}`
		local ok, result = pcall(function()
			local value =
				loadModule(name)[case.call](table.unpack(case.args or {}, 1, case.argCount or #(case.args or {})))
			return if TS.Promise.is(value) then value:expect() else value
		end)
		if not ok then
			table.insert(failures, `{label}: error {result}`)
		elseif type(case.expect) == "function" then
			if not case.expect(result) then
				table.insert(failures, `{label}: unexpected {show(result)}`)
			end
		elseif not equal(result, case.expect) then
			table.insert(failures, `{label}: got {show(result)}, JavaScript gives {show(case.expect)}`)
		end
	end
end
for name, writtenBy in written do
	for _, key in writtenBy() do
		table.insert(failures, `{name}: wrote the global {key}`)
	end
end
if #failures > 0 then
	print(table.concat(failures, "\n"))
	process.exit(1)
end
print(`ok {count}`)
