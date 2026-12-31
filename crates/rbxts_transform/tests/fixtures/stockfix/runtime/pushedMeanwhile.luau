return {
	calls = {
		{ call = "forEach", expect = { 6, 3 } },
		{ call = "values", expect = { { 2, 4 }, {}, {}, 17 } },
		{ call = "searches", expect = { true, -1, false, true } },
		{ call = "runQueue", expect = { { 1, 3, 30 }, { 10, 30, 300 } } },
	},
}
