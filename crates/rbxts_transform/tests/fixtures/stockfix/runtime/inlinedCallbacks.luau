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
		{
			call = "earlyReturns",
			args = { { 1, 2, 3, 4, 5 } },
			-- stylua: ignore
			expect = {
				3, -4, 5, 30, 40, 50, 2, "small, small, medium, medium, large", 1, 2, 5, 4, 3, false, false, 1, 2, 19,
			},
		},
		{ call = "returnsFromInside", args = { { 1, 2, 3 } }, expect = { 2, 3, 0, 2, 3 } },
		{ call = "counted", args = { { 1, 2, 3, 4 } }, expect = { 2, false, 4, "none", 2, 2 } },
		{ call = "counted", args = { { 1 }, { 1, 2 } }, expect = { 0, true, 1, 1, 1, 0 } },
		{ call = "longValues", args = { { 1, 2, 3 } }, expect = { "row-2", 20, "big", 1, 3, 5 } },
	},
}
