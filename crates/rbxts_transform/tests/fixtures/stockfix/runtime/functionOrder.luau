return {
	ambient = {
		globalBelow = function(n)
			return n + 1
		end,
	},
	calls = {
		{ call = "atLoad", expect = { "main setup 4 aa", "settings", 11, 111 } },
		{ call = "afterReturn", args = { "early" }, label = "(early)", expect = "early true false" },
		{ call = "afterReturn", args = { "table" }, label = "(table)", expect = "api" },
		{ call = "afterReturn", args = { "loop" }, label = "(loop)", expect = "in loop 2 early true false" },
		{ call = "calledLater", expect = { "first", "second", "size 2" } },
		{ call = "usesLaterVariables", expect = { "none", "1 0 3 4", "1 1 3 4" } },
		{ call = "perIteration", expect = { 0, 11, 22 } },
		{ call = "inSwitch", args = { 1 }, label = "(1)", expect = { "one", "nothing", "2" } },
		{ call = "inSwitch", args = { 2 }, label = "(2)", expect = { "two", "own", "2" } },
		{ call = "inSwitch", args = { 3 }, label = "(3)", expect = { "three" } },
		{ call = "inSwitch", args = { 4 }, label = "(4)", expect = { "default", "nothing", "2" } },
		{ call = "inConstructor", expect = { "3 36" } },
		{ call = "usesGlobal", expect = 2 },
		{ call = "unchanged", expect = { "below", "below" } },
		{ call = "usesLaterImports", expect = { 8, "first 9", 7 } },
		{ call = "readsLiveImport", expect = 1 },
	},
}
