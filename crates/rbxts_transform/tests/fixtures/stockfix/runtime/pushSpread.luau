return {
	ambient = {
		pair = function()
			return 1, 2
		end,
	},
	calls = {
		{ call = "pushes", args = { { 2, 3 } }, expect = { 7, 1, 2, 3, 0, 2, 3, 9, 1, 2, 7, 8 } },
		{ call = "unshifts", args = { { 2, 3 } }, expect = { 6, 0, 2, 3, 2, 3, 1 } },
		{ call = "ontoItself", expect = { "121251212", "123123" } },
		{ call = "order", expect = { "1222", "", "list 2 list 4 5" } },
		{ call = "withoutList", expect = {} },
		{ call = "withoutList", args = { {} }, label = "({})", expect = { 2, 2 } },
		{ call = "flattened", args = { { { 1, 2 }, {}, { 3 } } }, expect = { 1, 2, 3, 3, 2 } },
	},
}
