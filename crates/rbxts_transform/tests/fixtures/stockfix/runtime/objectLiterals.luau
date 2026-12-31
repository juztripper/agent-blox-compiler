return {
	calls = {
		{
			call = "inOnePiece",
			args = { { 1, 2 } },
			label = "({ 1, 2 })",
			expect = { name = "a", ids = { 2, 3 }, [3] = 4, nested = { last = 5 } },
		},
		{ call = "inOrder", expect = { "abc", 0, 0, 1, 20, 2 } },
		{ call = "computedKeys", expect = { x = 1, y = 2, y2 = 3, z = 1 } },
	},
}
