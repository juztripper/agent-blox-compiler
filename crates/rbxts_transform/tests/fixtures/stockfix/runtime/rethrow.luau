return {
	calls = {
		{ call = "numbers", expect = { 1, 2.5, 4 } },
		{ call = "again", expect = true },
		{ call = "narrowed", expect = "text" },
		{ call = "unknownValue", expect = "text" },
		{ call = "awaited", expect = { "not found", "not found", "not found", 5, 5, 5 } },
		{ call = "generator", expect = "text" },
	},
}
