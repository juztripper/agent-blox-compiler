return {
	calls = {
		{ call = "branches", expect = { 21, "outer", "own", 11, "given" } },
		{ call = "inTry", expect = { 2, 0.5 } },
		{ call = "asValue", expect = { 2, 0 } },
		{ call = "inside", expect = { 101, 5 } },
	},
}
