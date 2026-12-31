return {
	calls = {
		{ call = "numbersAndStrings", expect = { 1, "none", 0, 3, 4, 1 } },
		{ call = "numbersAndStrings", args = { 0, "" }, label = '(0, "")', expect = { 0, "", 0, 3, 0, 1 } },
		{ call = "falseStays", expect = { false, false, false, false, false, false, false } },
		{ call = "undefinedOnly", expect = { true, true, 5, false } },
		{ call = "truthiness", args = { "", 0 }, label = '("", 0)', expect = { "none", 5, 6, "missing", "", 0, 2, "x", true, "both" } },
		{ call = "truthiness", args = { "a", 7 }, label = '("a", 7)', expect = { "a", 7, 6, "missing", 1, 2, 8, "a", false, 7 } },
		{ call = "order", expect = { "abd", 1, 0, 1, 2, 12, 231 } },
		{ call = "afterLoop", args = { { 1, 6 } }, label = "({ 1, 6 })", expect = { 6, true, 6 } },
		{ call = "afterLoop", args = { { 1 } }, label = "({ 1 })", expect = { -1, "none", -1 } },
	},
}
