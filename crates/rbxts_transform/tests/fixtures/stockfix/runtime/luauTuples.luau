local function read(...)
	return ...
end

return {
	ambient = {
		world = {
			get = function(_, ...)
				return ...
			end,
		},
		read = read,
		mapEntries = function(entries, mapper)
			local results = {}
			for key, value in entries do
				local newValue, newKey = mapper(value, key)
				table.insert(results, if newValue == nil then "none" else newValue)
				table.insert(results, if newKey == nil then "none" else newKey)
			end
			return results
		end,
	},
	calls = {
		{ call = "severalResults", expect = { 1, 2, "x", true, 3, 4, 2, 8, 9, 10 } },
		{ call = "optionalReceiver", expect = 2 },
		{ call = "severalResultsOfACallback", expect = { { 1, "a!" }, { 2, "a" }, { 1, "none" } } },
		{ call = "eitherResultOfACallback", args = { 0 }, label = "(0)", expect = { 1, "a" } },
		{ call = "eitherResultOfACallback", args = { 1 }, label = "(1)", expect = { 1, "none" } },
		{ call = "eitherResultOfACallback", args = { 2 }, label = "(2)", expect = { "none", "none" } },
	},
}
