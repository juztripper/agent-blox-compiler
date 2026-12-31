return {
	calls = {
		{ call = "optimized", expect = { 0, 1, 2 } },
		{ call = "mapped", expect = { "A1" } },
		{ call = "matched", expect = { "a", "b" } },
		{ call = "uses", expect = { "a15", "a25", "b" } },
	},
}
