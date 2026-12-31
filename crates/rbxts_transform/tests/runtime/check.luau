-- Runs the specs of the runtime library (`include/`) with Lune, each test with a fresh library. Run from
-- `crates/rbxts_transform`:
--     lune run tests/runtime/check.luau [part of a test's name]
-- Prints `ok <tests>` and exits 0, or prints every failure and exits 1.
local process = require("@lune/process")
local task = require("@lune/task")

local runtime = require("./load")

local suites = {
	async = require("./async_spec"),
	cleanup = require("./cleanup_spec"),
	import = require("./import_spec"),
	instanceof = require("./instanceof_spec"),
	Promise = require("./promise_spec"),
	["roblox-lua-promise"] = require("./upstream_spec"),
}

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

local expect = {}

function expect.equal(actual: any, expected: any)
	local a, b = show(actual), show(expected)
	if a ~= b then
		error(`expected {b}, got {a}`, 2)
	end
end

-- `callback` throws a text that contains `part`. Returns what it threw.
function expect.throws(callback: () -> (), part: string): any
	local ok, message = pcall(callback)
	if ok then
		error(`expected an error with {show(part)}`, 2)
	elseif not string.find(tostring(message), part, 1, true) then
		error(`expected an error with {show(part)}, got {show(message)}`, 2)
	end
	return message
end

local failures, count = {}, 0
for suiteName, suite in suites do
	local names = {}
	for name in suite do
		table.insert(names, name)
	end
	table.sort(names)
	for _, name in names do
		local test = suite[name]
		local label = `{suiteName}: {name}`
		if string.find(label, process.args[1] or "", 1, true) then
			count += 1
			local warnings = {}
			local done, message = false, nil
			local thread = task.spawn(function()
				local ok, result = xpcall(test, function(err)
					return `{err}\n{debug.traceback()}`
				end, expect, function(globals)
					local all = table.clone(globals or {})
					all.warn = function(text)
						table.insert(warnings, text)
					end
					return runtime.load("include", all)
				end, warnings)
				done, message = true, if ok then nil else result
			end)
			local deadline = os.clock() + 5
			while not done and os.clock() < deadline do
				task.wait()
			end
			if not done then
				task.cancel(thread)
				message = "did not end"
			end
			if message then
				table.insert(failures, `{label}: {message}`)
			end
		end
	end
end

if #failures > 0 then
	print(table.concat(failures, "\n"))
	process.exit(1)
end
print(`ok {count}`)
process.exit(0)
