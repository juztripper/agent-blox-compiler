-- Compiled with roblox-ts v3.0.0
local TS = require(game:GetService("ReplicatedStorage"):WaitForChild("include"):WaitForChild("RuntimeLib"))
-- Parentheses, `tostring` and tables that Luau doesn't need.
local Early = setmetatable({
	A = 7,
	B = 8,
}, {
	__index = {
		[7] = "A",
		[8] = "B",
	},
})
local Values = setmetatable({
	["two words"] = 1,
	["end"] = 1,
	Below = -1,
	Half = 0.5,
	Shifted = 8,
}, {
	__index = {
		[1] = "end",
		[-1] = "Below",
		[0.5] = "Half",
		[8] = "Shifted",
	},
})
local Mixed
do
	local _inverse = {}
	Mixed = setmetatable({}, {
		__index = _inverse,
	})
	Mixed.Text = "text"
	Mixed.Number = 2
	_inverse[2] = "Number"
	local _value = #"abc"
	Mixed.Computed = _value
	_inverse[_value] = "Computed"
end
local function four()
	return 4
end
-- a member that names another one
local Related
do
	local _inverse = {}
	Related = setmetatable({}, {
		__index = _inverse,
	})
	local _value = four()
	Related.base = _value
	_inverse[_value] = "base"
	local _value_1 = Related.base + 1
	Related.next = _value_1
	_inverse[_value_1] = "next"
	local _value_2 = Related.next * four()
	Related["end"] = _value_2
	_inverse[_value_2] = "end"
	local _value_3 = Related["end"] + #{ Related.base }
	Related.last = _value_3
	_inverse[_value_3] = "last"
end
local _type
do
	local _inverse = {}
	_type = setmetatable({}, {
		__index = _inverse,
	})
	local _value = four()
	_type.a = _value
	_inverse[_value] = "a"
	local _value_1 = _type.a + 1
	_type.b = _value_1
	_inverse[_value_1] = "b"
end
local function related()
	return { Related.base, Related.next, Related["end"], Related.last, Related[5], _type.b }
end
local function enums()
	return { Early.B, Early[7], Values["two words"], Values[1], Values[-1], Values[0.5], Values[8], Mixed.Text, Mixed[2], Mixed[3] }
end
local function parentheses(a, b, c)
	local function get()
		return {
			value = a,
			next = function()
				return {
					value = b,
				}
			end,
		}
	end
	local function pair()
		return 1, 2
	end
	local function none(value)
		return value
	end
	local only = #{ (select(2, pair())), none() or 0 }
	local numbers = { get().value, get().next().value, (a + b) * c, a + (b - c), a - b - c, (a ^ b) ^ c, a ^ (b ^ c), (-a) ^ 2, - -a, (a * b) % c, (if a > b then a else b) + 1 }
	local truths = { (a < b) == (b < c), a ~= b, if a > b then (if b > c then 1 else 2) else 3 }
	local _length = #numbers
	local _array = table.move(numbers, 1, _length, 1, table.create(_length + 1))
	_array[_length + 1] = only
	table.move(truths, 1, #truths, _length + 2, _array)
	return _array
end
local function concatenation(count, list)
	local text = "n" .. count + 1 .. tostring(count) .. 5 .. #list .. -count
	text ..= count * 2
	local missing = list[11]
	return text .. tostring(missing)
end
local function returns()
	local log = {}
	local function early(value)
		if value > 1 then
			return
		end
		table.insert(log, `{value}`)
	end
	local function value(count)
		if count > 1 then
			return nil
		end
		return count
	end
	local _exp = { 1, 2, 0 }
	for _k, _v in _exp do
		early(_v, _k - 1, _exp)
	end
	for _, item in { 5, 6 } do
		table.insert(log, `{item}`)
	end
	local function guarded()
		local _exitType, _returns = TS.try(function()
			if #log > 0 then
				return TS.TRY_RETURN, table.pack(nil)
			end
		end, nil, function()
			table.insert(log, "finally")
		end)
		if _exitType then
			return unpack(_returns, 1, _returns.n)
		end
		table.insert(log, "never")
	end
	guarded()
	return { table.concat(log, " "), value(1), value(2) == nil, early(9) == nil }
end
return {
	related = related,
	enums = enums,
	parentheses = parentheses,
	concatenation = concatenation,
	returns = returns,
}
