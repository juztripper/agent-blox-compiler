return {
	calls = {
		{
			call = "shadowedAtContinue",
			expect = { "0 inner 99 2 3 1 inner 99 5 7 9 7 8 9 body 5 body 5", "0 1 2 3 1 3 5 7 9" },
		},
		{ call = "shadowedStep", expect = { 0, 100, 4 } },
		{ call = "recursiveInitializer", expect = { 3, 3, 2, 30, 2 } },
		{ call = "closures", expect = { "1 2 7 8", "1 2 5 7 8", "0 1" } },
		{ call = "closuresInHead", expect = "0 1 2 11 12 20 20" },
		{ call = "exits", args = { { 1, 2, 3, 4, 7, 5 } }, label = "(return)", expect = "two, 1 0, 3 0, 3 2, 4 0, 4 2, 4 3" },
		{ call = "exits", args = { { 4, 2, 9, 1 } }, label = "(break)", expect = "end two, 1 0" },
		{ call = "heads", expect = "3 1 1 3 4 13 0 2 4 3" },
	},
}
