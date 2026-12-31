return {
	calls = {
		{ call = "byBreak", expect = { "two", "close a", "after", "nil" } },
		{ call = "byReturn", expect = { "value", "close inner", "close outer", "12value" } },
		{
			call = "inTry",
			expect = { "close inner", "finally", "close outer", "2", "close loop", "nil" },
		},
		{ call = "tuple", expect = { 1, "x" } },
		{ call = "toTheEnd", expect = { "close end", "nil" } },
		{ call = "reused", expect = 0 },
		{ call = "delegated", expect = { "caught", "close inner", "close outer", "nil" } },
		{ call = "throwing", expect = 3 },
		{ call = "cancelled", expect = { "finally", "nil" } },
	},
}
