local nan = 0 / 0

return {
	calls = {
		{ call = "sizes", args = { {}, {} }, expect = { false, true, false, true, true, false, false } },
		{ call = "sizes", args = { { a = 1 }, { true } }, label = "(1)", expect = { true, false, true, false, false, false, false } },
		{ call = "positions", args = { { 5, 6 }, 5 }, label = "(first)", expect = { true, false, true, true, false } },
		{ call = "positions", args = { { 5, 6 }, 6 }, label = "(second)", expect = { true, false, true, true, true } },
		{ call = "positions", args = { { 5, 6 }, 7 }, label = "(missing)", expect = { false, true, false, false, false } },
		{ call = "sums", args = { { 5, 6 }, 6 }, label = "(second)", expect = { 2, 0, 4, 1.5 } },
		{ call = "sums", args = { { 5, 6 }, 7 }, label = "(missing)", expect = { 0, -2, 2, -0.5 } },
		{ call = "opposites", args = { {}, { 3 }, nan }, expect = { true, true, false, true, false, true, true } },
		{ call = "drain", args = { { a = 1, b = 2 } }, expect = 2 },
		-- a predicate that is not known to give a boolean is still compared with `true`
		{ call = "predicates", args = { { 1, 2, 3 } }, expect = { 2, 2, 1, 0, 0, false } },
	},
}
