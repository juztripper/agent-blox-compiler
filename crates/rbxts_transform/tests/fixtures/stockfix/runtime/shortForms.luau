return {
	calls = {
		{ call = "related", expect = { 4, 5, 20, 21, "next", 5 } },
		{ call = "enums", expect = { 8, "A", 1, "end", "Below", "Half", "Shifted", "text", "Number", "Computed" } },
		{ call = "parentheses", args = { 3, 4, 2 }, argCount = 3, label = '(3, 4, 2)', expect = { 3, 4, 14, 5, -3, 6561, 43046721, 9, 3, 0, 5, 2, false, true, 3 } },
		{ call = "parentheses", args = { 2, 1, 3 }, argCount = 3, label = '(2, 1, 3)', expect = { 2, 1, 9, 0, -2, 8, 2, 4, 2, 2, 3, 2, false, true, 2 } },
		{ call = "returns", expect = { "1 0 5 6 finally", 1, true, true } },
		{ call = "concatenation", args = { 3, { 1 } }, label = "(3, { 1 })", expect = "n4351-36nil" },
	},
}
