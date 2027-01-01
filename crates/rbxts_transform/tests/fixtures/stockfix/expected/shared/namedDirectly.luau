-- Compiled from src/shared/namedDirectly.ts
-- What an initializer needs statements for is written into the variable itself, where nothing in them has its name.
local function direct(list)
	local count = 1
	local old = count
	count += 1
	-- ▼ ReadonlyArray.map ▼
	local doubled = table.create(#list)
	for _k, value in list do
		doubled[_k] = value * 2
	end
	-- ▲ ReadonlyArray.map ▲
	-- ▼ ReadonlyArray.find ▼
	local found
	for _, value in list do
		if value > 1 then
			found = value
			break
		end
	end
	-- ▲ ReadonlyArray.find ▲
	local either
	if count > 1 then
		-- ▼ ReadonlyArray.filter ▼
		local _newValue = {}
		local _length = 0
		for _, value in list do
			if value > 1 then
				_length += 1
				_newValue[_length] = value
			end
		end
		-- ▲ ReadonlyArray.filter ▲
		either = _newValue
	else
		either = {}
	end
	local _length = #list
	local _type = table.move(list, 1, _length, 1, table.create(_length + 1))
	_type[_length + 1] = count
	return { old, count, #doubled, found, #either, #_type }
end
local function sameName(list)
	-- ▼ ReadonlyArray.find ▼
	local _result
	for _, item in list do
		if item > 1 then
			_result = item
			break
		end
	end
	-- ▲ ReadonlyArray.find ▲
	local item = _result
	-- ▼ ReadonlyArray.map ▼
	local _newValue = table.create(#list)
	for _k, entry in list do
		local value = entry + 1
		_newValue[_k] = value
	end
	-- ▲ ReadonlyArray.map ▲
	local value = _newValue
	-- ▼ ReadonlyArray.map ▼
	local print = table.create(#list)
	for _k, value in list do
		local text = tostring(value)
		print[_k] = text
	end
	-- ▲ ReadonlyArray.map ▲
	local tostring2 = 5
	return { item, value[1], print[1], tostring2 }
end
local function laterChanges(list)
	local read = {}
	local _arg0 = function(value, _, all)
		table.insert(read, function()
			return #all
		end)
		return value
	end
	-- ▼ ReadonlyArray.map ▼
	local kept = table.create(#list)
	local _last = if getmetatable(list) == nil then table.maxn(list) else math.huge
	for _k, _v in list do
		if _k > _last then
			continue
		end
		kept[_k] = _arg0(_v, _k - 1, list)
	end
	-- ▲ ReadonlyArray.map ▲
	local function get()
		return #kept
	end
	kept = {}
	local count = #list
	local function _next()
		local now = count
		count += 1
		return function()
			return now
		end
	end
	local first = _next()
	local second = _next()
	return { get(), read[1](), first(), second(), count }
end
local function selfReference()
	local Made
	local _class = setmetatable({}, {
		__tostring = function()
			return "Anonymous"
		end,
	})
	_class.__index = _class
	function _class.new()
		return setmetatable({
			value = 1,
		}, _class)
	end
	function _class:constructor()
		self.value = 1
	end
	function _class:again()
		return Made.new()
	end
	Made = _class
	local Other
	do
		local Inner = setmetatable({}, {
			__tostring = function()
				return "Inner"
			end,
		})
		Inner.__index = Inner
		function Inner.new()
			return setmetatable({}, Inner)
		end
		function Inner:constructor()
		end
		function Inner:me()
			return Inner
		end
		Other = Inner
	end
	return { Made:again().value, Other.new():me() == Other }
end
return {
	direct = direct,
	sameName = sameName,
	laterChanges = laterChanges,
	selfReference = selfReference,
}
