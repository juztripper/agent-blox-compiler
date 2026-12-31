local nothing = { 1, "none", "none" }
local stored = { 7, "b" }
local pair = { 2, 1, "a" }
local same = { 2, 7, "b" }
return {
	calls = {
		{ call = "asserted", expect = { nothing, nothing, nothing, nothing, nothing, nothing } },
		{ call = "voidCall", args = { {} }, label = "({})", expect = { "none", "ran" } },
		{ call = "optional", expect = { nothing, nothing, nothing, nothing } },
		{ call = "optional", args = { stored }, label = "(stored)", expect = { same, same, same, same } },
		{ call = "conditional", args = { true }, label = "(true)", expect = { pair, nothing, pair } },
		{ call = "conditional", args = { false }, label = "(false)", expect = { nothing, pair, nothing } },
		{ call = "never", args = { true }, label = "(true)", expect = true },
		{ call = "never", args = { false }, label = "(false)", expect = false },
		{ call = "inTry", expect = nothing },
		{ call = "optionalInTry", expect = nothing },
		{ call = "optionalInTry", args = { stored }, label = "(stored)", expect = same },
		{ call = "stated", args = { stored }, label = "(stored)", expect = { same, same, pair, pair } },
		{ call = "hiddenTuple", args = { stored }, label = "(stored)", expect = { same, same, same, same } },
		{ call = "iterator", expect = { "1 v1", "2 v2", "3 v3" } },
	},
}
