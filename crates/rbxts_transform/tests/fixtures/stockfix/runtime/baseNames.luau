return {
	calls = {
		{ call = "named", expect = { "the dog!", "made dog", 6, "the c!?" } },
		{ call = "nested", expect = "the outer 10 5" },
		{ call = "computed", expect = { 1, 6 } },
		{ call = "hidden", expect = { "the parameter", "local the animal" } },
		{ call = "changing", expect = { 10, 2, 50 } },
	},
}
