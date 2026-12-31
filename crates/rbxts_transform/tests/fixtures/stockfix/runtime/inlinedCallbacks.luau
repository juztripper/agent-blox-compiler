return {
	calls = {
		{ call = "outerUnderscore", expect = { 1, 2, 3, 11 } },
		{ call = "writtenUnderscore", expect = 6 },
		{ call = "nestedLoops", args = { { { 1, 2 }, { 3 } } }, expect = 6 },
		{ call = "itemNamedAsKey", expect = { 1, 40, 1, 6, 20, true, 2, 102 } },
		{ call = "errorLevel", expect = true },
		{ call = "reduced", args = { { 2, 5, 2 } }, expect = { 9, 5, 9, 2, 0, 2, 7, 81 } },
		{ call = "firstTwo", args = { { 5, 6, 7 } }, expect = { 5, 6 } },
		{ call = "filled", args = { { 3, 4 } }, expect = { 9, 1, true, 2, 8 } },
	},
}
