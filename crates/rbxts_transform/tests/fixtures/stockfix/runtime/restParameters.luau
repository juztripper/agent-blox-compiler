return {
	ambient = {
		argumentCount = function(...)
			return select("#", ...)
		end,
	},
	calls = {
		{ call = "passedOn", expect = { 2, 104, 3, 2 } },
		{ call = "trailing", expect = { 2, 1, 0 } },
		{ call = "kept", expect = { 2, 2, 1, 3, 2 } },
		{ call = "throughCallbacks", expect = { 2, 3, 2, 5 } },
	},
}
