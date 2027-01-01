return {
	calls = {
		{ call = "cooldowns", expect = { true, false, true, 2, 2 } },
		{ call = "empty", expect = 1 },
		{ call = "ordered", expect = { 1, 2, 3, "a" } },
		{ call = "tree", expect = 12 },
		{ call = "subclasses", expect = { 3, 3, 4, "loud", "quiet" } },
		{ call = "others", expect = { 4, 5, 8, 0, 2, "name" } },
		{ call = "kept", expect = { 2, true, 1, false } },
	},
}
