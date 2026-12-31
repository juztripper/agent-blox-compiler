return {
	calls = {
		{ call = "lists", expect = { true, true, false, true, false, true, false, true } },
		{ call = "records", expect = { true, false, true } },
		{ call = "response", args = { { StatusCode = 200, Body = "b" } }, expect = { StatusCode = 200, Body = "b!" } },
	},
}
