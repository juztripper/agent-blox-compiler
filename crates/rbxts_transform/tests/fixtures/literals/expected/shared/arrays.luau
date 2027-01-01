-- Compiled from src/shared/arrays.ts
-- Hand-written literals fixture: array literals and array spread.
local simple = { 1, 2, 3 }
local empty = {}
local holes = { 1, nil, 3 }
local nested = { { 1 }, { 2, { 3 } }, {} }
local calls = { sideEffect(), sideEffect() }
local withPrereq = { 1, n or 2, 3 }
local spreadOnly = table.move(arr, 1, #arr, 1, {})
local spreadEnd = { 1, 2 }
table.move(arr, 1, #arr, 3, spreadEnd)
local spreadMiddle = { 1 }
local _length = #arr
table.move(arr, 1, _length, 2, spreadMiddle)
spreadMiddle[_length + 2] = 2
spreadMiddle[_length + 3] = 3
local _length_1 = #arr
local spreadTwo = table.move(arr, 1, _length_1, 1, {})
local _list = getArr()
table.move(_list, 1, #_list, _length_1 + 1, spreadTwo)
local _length_2 = #readonlyArr
local spreadReadonly = table.move(readonlyArr, 1, _length_2, 1, table.create(_length_2 + 1))
spreadReadonly[_length_2 + 1] = 0
local spreadString = {}
local _length_3 = 0
for _char in string.gmatch(str, utf8.charpattern) do
	_length_3 += 1
	spreadString[_length_3] = _char
end
local spreadStringMiddle = { "a" }
local _length_4 = 1
for _char in string.gmatch(str, utf8.charpattern) do
	_length_4 += 1
	spreadStringMiddle[_length_4] = _char
end
spreadStringMiddle[_length_4 + 1] = "b"
local spreadSet = { 0 }
local _length_5 = 1
for _v in set do
	_length_5 += 1
	spreadSet[_length_5] = _v
end
spreadSet[_length_5 + 1] = 1
local spreadMap = {}
local _length_6 = 0
for _k, _v in map do
	_length_6 += 1
	spreadMap[_length_6] = { _k, _v }
end
local spreadGenerator = {}
local _length_7 = 0
local _next = gen.next
while true do
	local _result = _next()
	if _result.done then
		break
	end
	_length_7 += 1
	spreadGenerator[_length_7] = _result.value
end
spreadGenerator[_length_7 + 1] = 9
local spreadIterable = {}
local _length_8 = 0
for _result in iter do
	_length_8 += 1
	spreadIterable[_length_8] = _result
end
local spreadTupleIterable = { 1 }
local _length_9 = 1
local _iterFunc = tupleIter
while true do
	local _results = { _iterFunc() }
	if _results[1] == nil then
		break
	end
	_length_9 += 1
	spreadTupleIterable[_length_9] = _results
end
spreadTupleIterable[_length_9 + 1] = 2
local spreadShared = {}
local _length_10 = 0
for _k, _v in shared do
	_length_10 += 1
	spreadShared[_length_10] = { _k, _v }
end
local _length_11 = #tuple
local spreadTuple = table.move(tuple, 1, _length_11, 1, table.create(_length_11 + 1))
spreadTuple[_length_11 + 1] = 1
local spreadLiteral = { 1, 2 }
local _length_12 = #spreadLiteral
spreadLiteral[_length_12 + 1] = 3
local _length_13 = #arr
local prereqAfterSpread = table.move(arr, 1, _length_13, 1, table.create(_length_13 + 2))
prereqAfterSpread[_length_13 + 1] = n or 1
prereqAfterSpread[_length_13 + 2] = 2
local prereqBeforeSpread = { n or 1 }
table.move(arr, 1, #arr, 2, prereqBeforeSpread)
local spreadStringLiteral = {}
local _length_14 = 0
for _char in string.gmatch("abc", utf8.charpattern) do
	_length_14 += 1
	spreadStringLiteral[_length_14] = _char
end
local _object = table.clone({
	b = 2,
})
setmetatable(_object, nil)
local objectsInArray = { {
	a = 1,
}, _object, table.move(arr, 1, #arr, 1, {}) }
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
