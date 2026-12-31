return {
	calls = {
		{ call = "rest", expect = { 1, 2, 3, 2 } },
		{ call = "defaults", expect = { 1, 2, 10 } },
		{ call = "destructured", expect = { 1, 2 } },
		{ call = "method", expect = { 2, 5, 2 } },
		{ call = "throwsAtCall", expect = false },
		{ call = "closure", expect = { 2 } },
		{ call = "nested", expect = { 3, 2 } },
	},
}
