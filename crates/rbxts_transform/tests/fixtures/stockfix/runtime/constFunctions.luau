return {
	calls = {
		{ call = "names", expect = { "ownName", "below" } },
		{ call = "factorial", args = { 5 }, label = "(5)", expect = 120 },
		{ call = "forms", expect = { true, false, 2, 3, 2, 1, 9 } },
		{ call = "perRound", expect = { 3, 6, 9 } },
	},
}
