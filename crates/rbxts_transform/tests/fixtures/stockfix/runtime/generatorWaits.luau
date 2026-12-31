return {
	calls = {
		{ call = "loop", expect = { 1, 2 } },
		{ call = "spread", expect = { 1, 2, 1, 2 } },
		{ call = "byHand", expect = { 1, false, 2, "end 5", true, true, true } },
		{ call = "delegated", expect = { 1, 2, 10, 20 } },
		{ call = "inAsync", expect = { 1, 2 } },
		{ call = "throwsAfterWait", expect = { 5, true } },
		{ call = "reentrant", expect = { "refused", "first 1", "second 2", "refused" } },
		{ call = "cancelledConsumer", expect = { 1, 2 } },
	},
}
