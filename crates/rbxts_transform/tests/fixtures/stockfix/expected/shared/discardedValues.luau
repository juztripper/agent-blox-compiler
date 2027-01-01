-- Compiled from src/shared/discardedValues.ts
-- Expressions whose value is unused: `&&`, `||`, `??`, `?:` and `,` are statements, not values that are stored.
local function logical(n, text)
	local log = {}
	local function add(s)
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
	local _list = box.list
	if _list then
		table.insert(_list, 4)
	end
	a += 1
	b += 1
	a += 1
	local last = b
	local _exp = box.value or "none"
	-- ▼ ReadonlyMap.size ▼
	local _size = 0
	for _ in seen do
		_size += 1
	end
	-- ▲ ReadonlyMap.size ▲
	local _list_1 = box.list
	return { a, b, last, _exp, _size, _list_1 and table.concat(_list_1, " ") or "no list" }
end
local function callbacks()
	local log = {}
	local list = { 1, 2, 3 }
	local _last = if getmetatable(list) == nil then table.maxn(list) else math.huge
	for _k, x in list do
		if _k > _last then
			continue
		end
		if x > 1 then
			table.insert(log, x)
		end
	end
	local _last_1 = if getmetatable(list) == nil then table.maxn(list) else math.huge
	for _k, x in list do
		if _k > _last_1 then
			continue
		end
		if x > 2 then
			table.insert(log, x * 10)
		end
	end
	local _last_2 = if getmetatable(list) == nil then table.maxn(list) else math.huge
	for _k, x in list do
		if _k > _last_2 then
			continue
		end
		table.insert(log, -x)
	end
	return log
end
-- what is thrown away still runs, once
local function effects()
	local log = {}
	local function pair()
		table.insert(log, "pair")
		return 1, true
	end
	local function yes()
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
-- what takes these functions says that they return nothing, so `void` needs no `return nil`; `read` returns `undefined`
local function voidHandlers()
	local log = {}
	local function add(x)
		table.insert(log, x)
		return #log
	end
	local handlers = {
		click = function(x)
			add(x)
		end,
		close = function()
			add(2)
		end,
		read = function()
			add(3)
			return nil
		end,
	}
	handlers.click(1)
	local _close = handlers.close
	if _close then
		_close()
	end
	local _array = { handlers.read() == nil }
	table.move(log, 1, #log, 2, _array)
	return _array
end
return {
	logical = logical,
	writes = writes,
	callbacks = callbacks,
	effects = effects,
	voidHandlers = voidHandlers,
}
