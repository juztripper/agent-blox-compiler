return {
	calls = {
		{ call = "reads", args = { { 4, 5, 6 }, 1 }, expect = { 4, 5, 4, 5, 6, 15, 4 } },
		{ call = "named", expect = { 1, "ab", "ab", "none" } },
		{ call = "indexesAsText", expect = { 15, 6, 7, 1, 3 } },
	},
}
