-- Compiled with roblox-ts v3.0.0
-- Expressions whose value is unused: `&&`, `||`, `??`, `?:` and `,` are statements, not values that are stored.
local function logical(n, text)
	local log = {}
	local add = function(s)
		table.insert(log, s)
		return s ~= "false"
	end
	if n > 1 then
		add("and")
	end
	if not (n > 1) then
		add("or")
	end
	if text == nil then
		add("coalesce")
	end
	-- 0, NaN and "" are falsy
	if n ~= 0 and n == n and n then
		add("n")
	end
	if text ~= "" and text then
		add("text")
	end
	if not (text ~= "" and text) then
		add("no text")
	end
	if add("false") then
		add("never")
	end
	if not (add("false") or add("a")) then
		add("never")
	end
	if not (add("b") and add("false")) then
		add("c")
	end
	if n > 0 then
		if add("d") then
			add("e")
		else
			add("never")
		end
	end
	return table.concat(log, " ")
end
local function writes(flag)
	local a = 1
	local b = 2
	local box = {}
	local seen = {}
	if flag then
		a += 1
	end
	if not flag then
		b = 10
	end
	if flag then
		a += 10
	else
		b -= 1
	end
	if not flag then
		if box.value == nil then
			box.value = 5
		end
	end
	if flag then
		a, b = b, a
	end
	if flag then
		seen.key = a
	end
	if flag then
		local _value = box.list
		if _value == nil then
			_value = {}
			box.list = _value
		end
		-- ▼ Array.push ▼
		table.insert(_value, a)
		table.insert(_value, b)
		-- ▲ Array.push ▲
	end
	if box.list then
		table.insert(box.list, 3)
	end
	local _result = box.list
	if _result ~= nil then
		table.insert(_result, 4)
	end
	a += 1
	b += 1
	a += 1
	local last = b
	local _condition = box.value
	if _condition == nil then
		_condition = "none"
	end
	-- ▼ ReadonlyMap.size ▼
	local _size = 0
	for _ in seen do
		_size += 1
	end
	-- ▲ ReadonlyMap.size ▲
	local _result_1 = box.list
	if _result_1 ~= nil then
		_result_1 = table.concat(_result_1, " ")
	end
	local _condition_1 = _result_1
	if _condition_1 == nil then
		_condition_1 = "no list"
	end
	return { a, b, last, _condition, _size, _condition_1 }
end
local function callbacks()
	local log = {}
	local list = { 1, 2, 3 }
	for _, x in list do
		local _condition = x > 1
		if _condition then
			table.insert(log, x)
			_condition = #log
		end
	end
	for _, x in list do
		local _result
		if x > 2 then
			table.insert(log, x * 10)
			_result = #log
		else
			_result = nil
		end
	end
	for _, x in list do
		table.insert(log, -x)
	end
	return log
end
-- what is thrown away still runs, once
local function effects()
	local log = {}
	local pair = function()
		table.insert(log, "pair")
		return 1, true
	end
	local yes = function()
		table.insert(log, "yes")
		return true
	end
	if yes() then
		pair()
	end
	yes()
	yes()
	pair()
	local _ = #log == 0
	local _1 = yes() == true
	return table.concat(log, " ")
end
return {
	logical = logical,
	writes = writes,
	callbacks = callbacks,
	effects = effects,
}
