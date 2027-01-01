return {
	ambient = { Vector3 = { new = vector.create, zero = vector.zero, one = vector.one } },
	calls = {
		{
			call = "run",
			expect = {
				tostring(vector.one * 0.5),
				tostring(vector.one * 3),
				tostring(vector.one * 4),
				tostring(vector.one * 2),
				tostring(vector.one * 2),
				tostring(vector.one * 2),
				tostring(vector.one * 3),
				"0.5",
				tostring(vector.one * 3),
				"2",
				"6",
				"false",
				"3",
				tostring(vector.one * 2),
				tostring(vector.one * -4),
				tostring(vector.one * 5),
				tostring(vector.one * 1),
			},
		},
	},
}
