return {
	calls = {
		{ call = "run", expect = { "sword", 3, "Shop", 3, 1, 2, 1, 2, "a", 5, 10, 10, 2, 3 } },
		{
			call = "long",
			args = { { positionAcross = 1, positionUpwards = 2, positionForward = 3, rotationAround = 4 } },
			label = "(place)",
			expect = 10,
		},
		{ call = "defaults", expect = { 0, 1, 20, 3 } },
		{ call = "variables", expect = { "sword", 3, "sword", 10, 1, 2, 60 } },
	},
}
