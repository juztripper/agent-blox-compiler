return {
	calls = {
		{ call = "imports", expect = { 3, 2, "table's", "table", 4, 7, 8, 6, 1, 6 } },
		{ call = "variables", expect = { "12", 2, 10, 5, 6, 7 } },
		{ call = "parameters", expect = { "a30", "b12", 10 } },
		{ call = "hoisted", expect = { 211, 2, 3, 5 } },
		{ call = "written", expect = { 1, 5, 5, 5, 5, 6, 9, 9, 6 } },
		{ call = "classes", expect = { "2x", "1x!1", 1, "type", true, true } },
		{ call = "containers", expect = { 1, 2, "$b", 1, 4, 3, 4 } },
		{ call = "loops", expect = { 0, 2, 0, 1, 7, "k8", "a", "b" } },
		{ call = "generated", expect = { 0, 1, 2 } },
		{
			call = "elements",
			expect = function(element)
				return element.tag(element.props).props.Name == "t"
			end,
		},
	},
}
