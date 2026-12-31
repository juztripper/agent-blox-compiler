-- Compiled from src/shared/liveExports.ts
local TS = require(game:GetService("ReplicatedStorage"):WaitForChild("include"):WaitForChild("RuntimeLib"))
-- An import of a variable that its module changes later has the new value. roblox-ts copies the variable when the module
-- loads, leaves out all but one export of a variable with two (`early`), and lets `export *` replace other exports.
local _liveModule = TS.import(script, game:GetService("ReplicatedStorage"), "shared", "liveModule")
local alsoEarly = _liveModule.alsoEarly
local change = _liveModule.change
local early = _liveModule.early
local loadedAll = _liveModule.loadedAll
local lose = _liveModule.lose
local step = _liveModule.step
local index = TS.import(script, game:GetService("ReplicatedStorage"), "shared", "liveIndex")
local function live()
	local function later()
		return _liveModule.count
	end
	local before = { _liveModule.count, _liveModule.default, _liveModule.read() }
	local _exp = _liveModule.count
	change()
	local text = `{_exp}{_liveModule.count}`
	local _length = #before
	local _array = table.move(before, 1, _length, 1, table.create(_length + 6))
	_array[_length + 1] = text
	_array[_length + 2] = _liveModule.count
	_array[_length + 3] = later()
	_array[_length + 4] = _liveModule.default
	_array[_length + 5] = _liveModule.read()
	_array[_length + 6] = ({
		count = _liveModule.count,
	}).count
	return _array
end
local function loaded()
	return { early, alsoEarly, step }
end
local function star()
	return { index.own, index.named, index.other, index.early, index.default }
end
local function patterns()
	local before = { _liveModule.lives, loadedAll, _liveModule.level }
	lose()
	local _length = #before
	local _array = table.move(before, 1, _length, 1, table.create(_length + 2))
	_array[_length + 1] = _liveModule.lives
	_array[_length + 2] = _liveModule.level
	return _array
end
return {
	live = live,
	loaded = loaded,
	star = star,
	patterns = patterns,
}
