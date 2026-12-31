return {
	ambient = {
		pair = function()
			return 1, 2
		end,
	},
	calls = {
		{ call = "onlyValues", expect = { [1] = 3, [3] = 3 } },
		{ call = "evaluationOrder", expect = { "a b c 0 d e 1 2", "a (bc) d () (e)" } },
		{ call = "listThatChanges", expect = { "1, 1, 2, 1, 2", "1, 2, 3, 1, 2, 3", "0, 1, 2, 3, 4, 0" } },
		{ call = "firstValueWithStatements", expect = { "5, 1, 2, 6", "3, 3, 3", "4, 4, 5, 5" } },
		{ call = "otherIterables", expect = { "abcdefgh", 3, "12a34" } },
		{ call = "tuples", expect = { "1, 2", "1, 2, 3", "0, 1, 2, 1, 2, 3" } },
	},
}
