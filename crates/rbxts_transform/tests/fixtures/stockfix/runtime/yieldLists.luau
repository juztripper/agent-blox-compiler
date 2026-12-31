return {
	calls = {
		{ call = "list", expect = { 1, 2, 3 } },
		{ call = "set", expect = { 4 } },
		{ call = "map", expect = { { "a", 1 } } },
		{ call = "characters", expect = { "a", "é", "b", "c" } },
		{ call = "iterableFunction", expect = { 1, 2, 3 } },
		{ call = "order", expect = { "read", "1", "2", "3", "nil" } },
		{ call = "branches", expect = { 1, 2, 3 } },
		{ call = "generators", expect = { 1, 2, 3, 4 } },
		{ call = "iterable", expect = { 1, 2 } },
		{ call = "nothingSent", expect = { "1", "nil", "2", "nil", "sent", "nil" } },
	},
}
