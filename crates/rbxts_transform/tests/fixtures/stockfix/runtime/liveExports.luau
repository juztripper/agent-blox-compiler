return {
	calls = {
		{ call = "live", expect = { 0, "a", "first", "02", 2, 2, "b", "second", 2 } },
		{ call = "loaded", expect = { 2, 2, 2 } },
		{ call = "star", expect = { "own!", "other", "other", 1, "default" } },
		{ call = "patterns", expect = { 3, true, 7, 2, 8 } },
	},
}
