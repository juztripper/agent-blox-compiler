return {
	calls = {
		{ call = "values", args = { true }, label = "(true)", expect = { 1, 7, 3, 3, 2, 13, 2, 4, false } },
		{
			call = "values",
			args = { false },
			label = "(false)",
			expect = { "none", "none", "none", "none", "none", "none", "none", "none", "none" },
		},
		{ call = "statements", args = { true }, label = "(true)", expect = "say shout shout a b" },
		{ call = "statements", args = { false }, label = "(false)", expect = "shout" },
		{ call = "conditions", expect = "no name" },
		{ call = "assignedInBetween", expect = { 1, 1, 2, true, 5, true } },
		{ call = "falseReceiver", expect = { 1, "none" } },
		{ call = "tuples", args = { true }, label = "(true)", expect = { 1, 2, "v" } },
		{ call = "tuples", args = { false }, label = "(false)", expect = { 0, 0, "none" } },
		{ call = "shortCircuit", expect = { 0, true, 0 } },
	},
}
