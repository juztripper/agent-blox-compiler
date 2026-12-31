return {
	calls = {
		{ call = "countersInCallbacks", args = { { 3, 1, 2 } }, expect = "0 0 2, 0, 1, 2" },
		{ call = "counterWrittenInCallback", args = { { 1, 2 } }, expect = 3 },
		{ call = "keptByFunctions", args = { { 1, 2, 3 } }, expect = "10 20 30 21 31 32 0 1 2" },
		{ call = "unusedResults", args = { { 1, 2, 3 } }, expect = { "2 3 -1 100 200 300 2 1 0 1", "1 2", 8, 0 } },
		{ call = "usedResults", expect = { 3, 0, "1 2 1 2 3 4" } },
		{ call = "assertedComparisons", args = { { 5, 2 }, { true } }, label = "(there)", expect = { true, true, 2 } },
		{ call = "assertedComparisons", args = { {}, {} }, label = "(missing)", expect = { false, false, 0 } },
	},
}
