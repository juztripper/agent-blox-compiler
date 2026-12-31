return {
	calls = {
		{ call = "counter", expect = { { 0, 1, 3, 4 }, 5 } },
		{ call = "temporaries", expect = { { 0, 2, 3 }, 4 } },
		{ call = "negated", expect = { 1, 3 } },
		{
			call = "nested",
			expect = { "try 0", "finally 0", "0 1", "two", "try 2", "finally 2", "2 1", "finally 3", "try 4", "finally 4", "4 1" },
		},
		{ call = "closures", expect = { 0, 1, 10, 20, 21 } },
		{ call = "innerOnly", expect = { 1, 2, 3 } },
	},
}
