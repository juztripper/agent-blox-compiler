return {
	calls = {
		{ call = "rethrow", expect = 1 },
		{ call = "macros", expect = { "table 2", "STRING 3" } },
		{ call = "digit", args = { "1" }, label = '("1")', expect = "20 b" },
		{ call = "keywords", expect = { 4, 5, 6, 7 } },
		{ call = "uses", expect = { 8, 9 } },
		{ call = "nested", expect = { 13, 10, 12 } },
		{ call = "ordinary", expect = 14 },
	},
}
