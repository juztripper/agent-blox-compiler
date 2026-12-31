return {
	calls = {
		{ call = "fromTable", expect = true },
		{ call = "fromLet", expect = true },
		{ call = "fromStatic", expect = true },
		{ call = "fixed", expect = 2 },
	},
}
