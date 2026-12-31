return {
	calls = {
		{ call = "instances", expect = { "Cat soft nil", "Dog  nil", "Rex small+loud nobody", 2, 0 } },
		{ call = "fields", expect = { "alive", "name", "tags", "tricks" } },
		{ call = "returned", expect = { 1, 2, 1, 2, 1, 2 } },
		{ call = "parameters", expect = 10 },
		{ call = "scoped", expect = { 6, 3 } },
	},
}
