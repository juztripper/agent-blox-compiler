return {
	calls = {
		{ call = "direct", args = { { 1, 2, 3 } }, label = "({ 1, 2, 3 })", expect = { 1, 2, 3, 2, 2, 4 } },
		{ call = "sameName", args = { { 1, 2 } }, label = "({ 1, 2 })", expect = { 2, 2, "1", 5 } },
		{ call = "laterChanges", args = { { 1, 2 } }, label = "({ 1, 2 })", expect = { 0, 2, 2, 3, 4 } },
		{ call = "selfReference", expect = { 1, true } },
	},
}
