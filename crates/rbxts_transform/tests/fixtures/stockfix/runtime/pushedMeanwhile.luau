return {
	calls = {
		{ call = "forEach", expect = { 6, 3 } },
		{ call = "values", expect = { { 2, 4 }, {}, {}, 17 } },
		{ call = "searches", expect = { true, -1, false, true } },
		{ call = "runQueue", expect = { { 1, 3, 30 }, { 10, 30, 300 } } },
		{ call = "throughMethod", expect = { 1, 2, 3, 10, 20, 30, 10, 20, 30, 100, 200, 300 } },
		{ call = "throughFunction", expect = { 1, 2, 1, 2, 1, 2, 1, 2 } },
		{ call = "throughCallbacks", expect = { 2, 4 } },
		{ call = "byIndex", expect = { 1, 2, 3, 2, 4 } },
		{ call = "replaced", expect = { 1, 2 } },
		{ call = "throughOthers", expect = { 1, 2, 3, 10, 20, 30 } },
		{ call = "runOwnLists", expect = { 3, 5, 27140 } },
	},
}
