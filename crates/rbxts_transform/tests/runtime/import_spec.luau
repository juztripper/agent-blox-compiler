-- `TS.import`: modules are tables here, and `require` runs their function once, as the engine does.
local function modules()
	local loaded = {}
	local function requireModule(module)
		local state = loaded[module]
		if not state then
			local ok, value = pcall(module.source, module)
			state = { ok = ok, value = value }
			loaded[module] = state
		end
		if not state.ok then
			error("Requested module experienced an error while loading", 0)
		end
		return state.value
	end
	local function module(name: string, source)
		return {
			Name = name,
			ClassName = "ModuleScript",
			source = source,
			GetFullName = function()
				return `ReplicatedStorage.{name}`
			end,
		}
	end
	return module, requireModule
end

return {
	["loads a module once"] = function(expect, load)
		local module, requireModule = modules()
		local TS = load({ require = requireModule })
		local runs = 0
		local a = module("a", function()
			runs += 1
			return { value = 1 }
		end)
		local main = module("main")
		local first = TS.import(main, a)
		expect.equal(first.value, 1)
		expect.equal(TS.import(main, a) == first, true)
		expect.equal(runs, 1)
	end,

	["a circular import is an error that names the chain"] = function(expect, load)
		local module, requireModule = modules()
		local TS = load({ require = requireModule })
		local main, a, b = module("main"), nil, nil
		local message
		a = module("a", function(script)
			TS.import(script, b)
		end)
		b = module("b", function(script)
			message = expect.throws(function()
				TS.import(script, a)
			end, "a  ⇒ b  ⇒ a")
			error(message, 0)
		end)
		expect.throws(function()
			TS.import(main, a)
		end, "")
		expect.equal(message ~= nil, true)
	end,

	-- the usual way around a circular import
	["a loaded module can import one that imports it"] = function(expect, load)
		local module, requireModule = modules()
		local TS = load({ require = requireModule })
		local main, a, b = module("main"), nil, nil
		a = module("a", function(script)
			return {
				lazy = function()
					return TS.import(script, b)
				end,
			}
		end)
		b = module("b", function(script)
			return { a = TS.import(script, a) }
		end)
		local loadedA = TS.import(main, a)
		expect.equal(loadedA.lazy().a == loadedA, true)
	end,

	["a failed import does not break the next ones"] = function(expect, load)
		local module, requireModule = modules()
		local TS = load({ require = requireModule })
		local main, other = module("main"), module("other")
		local a, b
		a = module("a", function(script)
			pcall(TS.import, script, b)
			return "a"
		end)
		b = module("b", function(script)
			return TS.import(script, a)
		end)
		-- `b` fails for good, because `a` is still loading
		expect.equal(TS.import(main, a), "a")
		expect.equal(TS.import(other, a), "a")

		-- `c` failed while `d` loaded it, so nobody loads `c` any more
		local c, d
		c = module("c", function(script)
			TS.import(script, module("broken", function()
				error("x")
			end))
		end)
		d = module("d", function(script)
			pcall(TS.import, script, c)
			return "d"
		end)
		expect.equal(TS.import(main, d), "d")
		local e = module("e", function()
			return "e"
		end)
		expect.equal(TS.import(c, e), "e")
		expect.equal(TS.import(d, e), "e")
	end,

	["a failed import says what and where"] = function(expect, load)
		local module, requireModule = modules()
		local TS = load({ require = requireModule })
		local main = module("main")
		local parent = module("parent", function(script)
			TS.import(script, module("broken", function()
				error("x")
			end))
		end)
		local message = expect.throws(function()
			TS.import(main, parent)
		end, "roblox-ts: Failed to import ReplicatedStorage.parent: Requested module experienced an error while loading")
		expect.equal(string.find(message, "Imported by ReplicatedStorage.main", 1, true) ~= nil, true)

		local folder = module("folder")
		folder.ClassName = "Folder"
		expect.throws(function()
			TS.import(main, folder)
		end, "Expected ModuleScript, got Folder: ReplicatedStorage.folder\nImported by ReplicatedStorage.main")
	end,

	["a missing package says which and where"] = function(expect, load)
		local module = modules()
		local TS = load()
		local main = module("main")
		function main:FindFirstChild()
			return nil
		end
		expect.throws(function()
			TS.getModule(main, "@rbxts", "signal")
		end, "Could not find module: @rbxts/signal\nImported by ReplicatedStorage.main")
	end,

	["a helper that this library does not have"] = function(expect, load)
		local TS = load()
		expect.throws(function()
			TS.Object_keys({})
		end, 'This runtime library has no "Object_keys"')
	end,
}
