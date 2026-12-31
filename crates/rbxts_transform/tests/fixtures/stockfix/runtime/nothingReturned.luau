return {
	calls = {
		{ call = "pushed", expect = { 1, 2, 3 } },
		{ call = "compared", expect = { false, "nil", "nil", true } },
		{ call = "returned", expect = 2 },
	},
}
