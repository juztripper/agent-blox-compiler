local function gives(value, depth)
	return function(result)
		for _ = 1, depth or 1 do
			result = result()
		end
		return result == value
	end
end
return {
	calls = {
		{ call = "fromTry", expect = gives(1) },
		{ call = "fromCatch", expect = gives(2) },
		{ call = "fromFinally", expect = gives(3) },
		{ call = "beforeFinally", args = { {} }, label = "({})", expect = gives(1) },
		{ call = "nested", expect = gives(5) },
		{ call = "inReturned", expect = gives(6, 2) },
		{ call = "arrowBody", expect = gives(7) },
		{ call = "inLoop", expect = gives(2) },
	},
}
