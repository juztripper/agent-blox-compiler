-- Compiled with roblox-ts v3.0.0
-- The list methods visit the values that the list has when they start. roblox-ts visited the ones that the callback adds,
-- too, which could go on forever.
local function forEach()
	local list = { 1, 2, 3 }
	local calls = 0
	local _arg0 = function(x)
		local _original = calls
		calls += 1
		if _original < 10 then
			table.insert(list, x)
		end
	end
	for _k = 1, #list do
		local _v = list[_k]
		if _v == nil then
			continue
		end
		_arg0(_v, _k - 1, list)
	end
	return { #list, calls }
end
local function values()
	local list = { 1, 2 }
	local more = function()
		table.insert(list, 7)
		return #list
	end
	local _arg0 = function(x)
		table.insert(list, x)
		return x * 2
	end
	-- ▼ ReadonlyArray.map ▼
	local _newValue = table.create(#list)
	for _k = 1, #list do
		local _v = list[_k]
		if _v == nil then
			continue
		end
		_newValue[_k] = _arg0(_v, _k - 1, list)
	end
	-- ▲ ReadonlyArray.map ▲
	local _arg0_1 = function(x)
		table.insert(list, 3)
		return x == 3
	end
	-- ▼ ReadonlyArray.filter ▼
	local _newValue_1 = {}
	local _length = 0
	for _k = 1, #list do
		local _v = list[_k]
		if _v == nil then
			continue
		end
		if _arg0_1(_v, _k - 1, list) == true then
			_length += 1
			_newValue_1[_length] = _v
		end
	end
	-- ▲ ReadonlyArray.filter ▲
	local _arg0_2 = function(x)
		local add = function()
			table.insert(list, 1, 0)
			return #list
		end
		add()
		return if x > 1 then x else nil
	end
	-- ▼ ReadonlyArray.mapFiltered ▼
	local _newValue_2 = {}
	local _length_1 = 0
	for _k = 1, #list do
		local _v = list[_k]
		if _v == nil then
			continue
		end
		local _result = _arg0_2(_v, _k - 1, list)
		if _result ~= nil then
			_length_1 += 1
			_newValue_2[_length_1] = _result
		end
	end
	-- ▲ ReadonlyArray.mapFiltered ▲
	local _exp = #list
	local _exp_1 = { 1 }
	-- ▼ ReadonlyArray.map ▼
	local _newValue_3 = table.create(#_exp_1)
	for _k, _v in _exp_1 do
		_newValue_3[_k] = more()
	end
	-- ▲ ReadonlyArray.map ▲
	return { _newValue, _newValue_1, _newValue_2, _exp + #_newValue_3 }
end
local function searches()
	local list = { 1, 2 }
	local add = function(value)
		local _index = #list + 1
		list[_index] = value
		return list[_index]
	end
	local _arg0 = function(x)
		table.insert(list, 5)
		return x == 5
	end
	-- ▼ ReadonlyArray.find ▼
	local _result
	for _i = 1, #list do
		local _v = list[_i]
		if _v == nil then
			continue
		end
		if _arg0(_v, _i - 1, list) == true then
			_result = _v
			break
		end
	end
	-- ▲ ReadonlyArray.find ▲
	local found = _result
	-- ▼ ReadonlyArray.findIndex ▼
	local _result_1 = -1
	for _i, x in { 1, 2 } do
		if x == add(x) + 1 then
			_result_1 = _i - 1
			break
		end
	end
	-- ▲ ReadonlyArray.findIndex ▲
	local index = _result_1
	local _arg0_1 = function(x)
		list[#list + 1] = 6
		return x == 6
	end
	-- ▼ ReadonlyArray.some ▼
	local _result_2 = false
	for _k = 1, #list do
		local _v = list[_k]
		if _v == nil then
			continue
		end
		if _arg0_1(_v, _k - 1, list) then
			_result_2 = true
			break
		end
	end
	-- ▲ ReadonlyArray.some ▲
	local some = _result_2
	local _arg0_2 = function(x)
		table.insert(list, #list + 1, 7)
		return x ~= 7
	end
	-- ▼ ReadonlyArray.every ▼
	local _result_3 = true
	for _k = 1, #list do
		local _v = list[_k]
		if _v == nil then
			continue
		end
		if not _arg0_2(_v, _k - 1, list) then
			_result_3 = false
			break
		end
	end
	-- ▲ ReadonlyArray.every ▲
	local every = _result_3
	return { found == nil, index, some, every }
end
local Queue
do
	Queue = setmetatable({}, {
		__tostring = function()
			return "Queue"
		end,
	})
	Queue.__index = Queue
	function Queue.new(...)
		local self = setmetatable({}, Queue)
		return self:constructor(...) or self
	end
	function Queue:constructor()
		self.jobs = { 1, 2, 3 }
	end
	function Queue:run()
		local seen = {}
		local _exp = self.jobs
		local _arg0 = function(job)
			table.insert(seen, job)
			table.remove(self.jobs, 1)
			table.insert(self.jobs, job * 10)
		end
		for _k = 1, #_exp do
			local _v = _exp[_k]
			if _v == nil then
				continue
			end
			_arg0(_v, _k - 1, _exp)
		end
		return { seen, self.jobs }
	end
end
local runQueue = function()
	return Queue.new():run()
end
return {
	forEach = forEach,
	values = values,
	searches = searches,
	Queue = Queue,
	runQueue = runQueue,
}
