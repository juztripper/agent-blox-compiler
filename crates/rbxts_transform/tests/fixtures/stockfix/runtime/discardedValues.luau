return {
	calls = {
		{ call = "logical", args = { 2, "x" }, label = "(2, x)", expect = "and n text false false a b false c d e" },
		{ call = "logical", args = { 0 }, label = "(0)", expect = "or coalesce no text false false a b false c" },
		{ call = "logical", args = { 1, "" }, label = "(1, '')", expect = "or n no text false false a b false c d e" },
		{ call = "writes", args = { true }, label = "(true)", expect = { 4, 13, 13, "none", 1, "2 12 3 4" } },
		{ call = "writes", args = { false }, label = "(false)", expect = { 3, 10, 10, 5, 0, "no list" } },
		{ call = "callbacks", expect = { 2, 3, 30, -1, -2, -3 } },
		{ call = "effects", expect = "yes pair yes yes pair yes" },
		{ call = "voidHandlers", expect = { true, 1, 2, 3 } },
	},
}
