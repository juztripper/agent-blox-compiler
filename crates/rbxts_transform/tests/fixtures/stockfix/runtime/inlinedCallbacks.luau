return {
	calls = {
		{ call = "outerUnderscore", expect = { 1, 2, 3, 11 } },
		{ call = "writtenUnderscore", expect = 6 },
		{ call = "nestedLoops", args = { { { 1, 2 }, { 3 } } }, expect = 6 },
		{ call = "itemNamedAsKey", expect = { 1, 40, 1, 6, 20, true, 2, 102 } },
		{ call = "errorLevel", expect = true },
	},
}
