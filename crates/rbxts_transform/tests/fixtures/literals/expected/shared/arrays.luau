-- Compiled with roblox-ts v3.0.0
-- Hand-written literals fixture: array literals and array spread.
local simple = { 1, 2, 3 }
local empty = {}
local holes = { 1, nil, 3 }
local nested = { { 1 }, { 2, { 3 } }, {} }
local calls = { sideEffect(), sideEffect() }
local withPrereq = { 1, n or 2, 3 }
local spreadOnly = table.clone(arr)
local spreadEnd = { 1, 2 }
local _length = #spreadEnd
table.move(arr, 1, #arr, _length + 1, spreadEnd)
local spreadMiddle = { 1 }
local _length_1 = #spreadMiddle
local _arrLength = #arr
table.move(arr, 1, _arrLength, _length_1 + 1, spreadMiddle)
_length_1 += _arrLength
spreadMiddle[_length_1 + 1] = 2
spreadMiddle[_length_1 + 2] = 3
local spreadTwo = table.clone(arr)
local _length_2 = #spreadTwo
local _array = getArr()
table.move(_array, 1, #_array, _length_2 + 1, spreadTwo)
local spreadReadonly = table.clone(readonlyArr)
local _length_3 = #spreadReadonly
spreadReadonly[_length_3 + 1] = 0
local spreadString = {}
local _length_4 = #spreadString
for _char in string.gmatch(str, utf8.charpattern) do
	_length_4 += 1
	spreadString[_length_4] = _char
end
local spreadStringMiddle = { "a" }
local _length_5 = #spreadStringMiddle
for _char in string.gmatch(str, utf8.charpattern) do
	_length_5 += 1
	spreadStringMiddle[_length_5] = _char
end
spreadStringMiddle[_length_5 + 1] = "b"
local spreadSet = { 0 }
local _length_6 = #spreadSet
for _v in set do
	_length_6 += 1
	spreadSet[_length_6] = _v
end
spreadSet[_length_6 + 1] = 1
local spreadMap = {}
local _length_7 = #spreadMap
for _k, _v in map do
	_length_7 += 1
	spreadMap[_length_7] = { _k, _v }
end
local spreadGenerator = {}
local _length_8 = #spreadGenerator
for _result in gen.next do
	if _result.done then
		break
	end
	_length_8 += 1
	spreadGenerator[_length_8] = _result.value
end
spreadGenerator[_length_8 + 1] = 9
local spreadIterable = {}
local _length_9 = #spreadIterable
for _result in iter do
	_length_9 += 1
	spreadIterable[_length_9] = _result
end
local spreadTupleIterable = { 1 }
local _length_10 = #spreadTupleIterable
local _iterFunc = tupleIter
while true do
	local _results = { _iterFunc() }
	if _results[1] == nil then
		break
	end
	_length_10 += 1
	spreadTupleIterable[_length_10] = _results
end
spreadTupleIterable[_length_10 + 1] = 2
local spreadShared = {}
local _length_11 = #spreadShared
for _k, _v in shared do
	_length_11 += 1
	spreadShared[_length_11] = { _k, _v }
end
local spreadTuple = table.clone(tuple)
local _length_12 = #spreadTuple
spreadTuple[_length_12 + 1] = 1
local spreadLiteral = { 1, 2 }
local _length_13 = #spreadLiteral
spreadLiteral[_length_13 + 1] = 3
local prereqAfterSpread = table.clone(arr)
local _length_14 = #prereqAfterSpread
prereqAfterSpread[_length_14 + 1] = n or 1
prereqAfterSpread[_length_14 + 2] = 2
local prereqBeforeSpread = { n or 1 }
local _length_15 = #prereqBeforeSpread
table.move(arr, 1, #arr, _length_15 + 1, prereqBeforeSpread)
local spreadStringLiteral = {}
local _length_16 = #spreadStringLiteral
for _char in string.gmatch("abc", utf8.charpattern) do
	_length_16 += 1
	spreadStringLiteral[_length_16] = _char
end
local _object = table.clone({
	b = 2,
})
setmetatable(_object, nil)
local objectsInArray = { {
	a = 1,
}, _object, table.clone(arr) }
return {
	simple = simple,
	empty = empty,
	holes = holes,
	nested = nested,
	calls = calls,
	withPrereq = withPrereq,
	spreadOnly = spreadOnly,
	spreadEnd = spreadEnd,
	spreadMiddle = spreadMiddle,
	spreadTwo = spreadTwo,
	spreadReadonly = spreadReadonly,
	spreadString = spreadString,
	spreadStringMiddle = spreadStringMiddle,
	spreadSet = spreadSet,
	spreadMap = spreadMap,
	spreadGenerator = spreadGenerator,
	spreadIterable = spreadIterable,
	spreadTupleIterable = spreadTupleIterable,
	spreadShared = spreadShared,
	spreadTuple = spreadTuple,
	spreadLiteral = spreadLiteral,
	prereqAfterSpread = prereqAfterSpread,
	prereqBeforeSpread = prereqBeforeSpread,
	spreadStringLiteral = spreadStringLiteral,
	objectsInArray = objectsInArray,
}
