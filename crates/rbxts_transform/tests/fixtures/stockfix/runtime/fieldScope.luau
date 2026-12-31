return {
	calls = {
		{ call = "parameter", expect = { "inner!", "outer", "outer", "outer", "own" } },
		{ call = "parameterProperty", expect = { "four 4", "outer 1", "four", 4 } },
		{ call = "patterns", expect = { "outer", "1", 3, 7, 2 } },
		{ call = "beforeSuper", expect = { "local made", "local", "outer", "outer made", " made" } },
		{ call = "ownName", expect = { 5, 3 } },
		{ call = "unusableNames", expect = { 40, 7 } },
		{ call = "besideTemporaries", expect = { 16, "not enough 7" } },
	},
}
