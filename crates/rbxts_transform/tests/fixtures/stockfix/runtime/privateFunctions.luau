return {
	calls = {
		{ call = "grid", expect = { "a", "b", true } },
		{ call = "kinds", expect = { 3, 0.25, "x", 2, 2, 2, 24 } },
		{ call = "names", expect = { 2, 4, "outside!", "<a>", 20 } },
		{ call = "readByName", expect = { "2key", 3, "key", true } },
		{ call = "readAtRunTime", expect = { "jumprun", "jump", "run" } },
		{ call = "readByAnotherFile", expect = { "2 elsewhere 3", 2, "elsewhere" } },
		{ call = "callEachOther", expect = { false, true } },
		{ call = "level", expect = false },
		{ call = "replaced", expect = "replaced" },
	},
}
