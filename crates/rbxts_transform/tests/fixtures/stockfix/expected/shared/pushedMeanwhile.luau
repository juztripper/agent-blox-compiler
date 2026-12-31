-- Compiled from src/shared/pushedMeanwhile.ts
-- The list methods visit the values that the list has when they start. roblox-ts visited the ones that the callback adds,
-- too, which could go on forever.
local function forEach()
	local list = { 1, 2, 3 }
	local calls = 0
	for _k = 1, #list do
		local x = list[_k]
		if x == nil then
			continue
		end
		local _original = calls
		calls += 1
		if _original < 10 then
			table.insert(list, x)
		end
	end
	return { #list, calls }
end
local function values()
	local list = { 1, 2 }
	local other = { 1 }
	local function more()
		table.insert(other, 7)
		return #other
	end
	-- ▼ ReadonlyArray.map ▼
	local _newValue = table.create(#list)
	for _k = 1, #list do
		local x = list[_k]
		if x == nil then
			continue
		end
		table.insert(list, x)
		_newValue[_k] = x * 2
	end
	-- ▲ ReadonlyArray.map ▲
	-- ▼ ReadonlyArray.filter ▼
	local _newValue_1 = {}
	local _length = 0
	for _k = 1, #list do
		local x = list[_k]
		if x == nil then
			continue
		end
		table.insert(list, 3)
		if x == 3 then
			_length += 1
			_newValue_1[_length] = x
		end
	end
	-- ▲ ReadonlyArray.filter ▲
	-- ▼ ReadonlyArray.mapFiltered ▼
	local _newValue_2 = {}
	local _length_1 = 0
	for _k = 1, #list do
		local x = list[_k]
		if x == nil then
			continue
		end
		local function add()
			table.insert(list, 1, 0)
			return #list
		end
		add()
		local _result = if x > 1 then x else nil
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
	local function add(value)
		local _index = #list + 1
		list[_index] = value
		return list[_index]
	end
	-- ▼ ReadonlyArray.find ▼
	local found
	for _k = 1, #list do
		local x = list[_k]
		if x == nil then
			continue
		end
		table.insert(list, 5)
		if x == 5 then
			found = x
			break
		end
	end
	-- ▲ ReadonlyArray.find ▲
	-- ▼ ReadonlyArray.findIndex ▼
	local index = -1
	for _i, x in { 1, 2 } do
		if x == add(x) + 1 then
			index = _i - 1
			break
		end
	end
	-- ▲ ReadonlyArray.findIndex ▲
	-- ▼ ReadonlyArray.some ▼
	local some = false
	for _k = 1, #list do
		local x = list[_k]
		if x == nil then
			continue
		end
		list[#list + 1] = 6
		if x == 6 then
			some = true
			break
		end
	end
	-- ▲ ReadonlyArray.some ▲
	-- ▼ ReadonlyArray.every ▼
	local every = true
	for _k = 1, #list do
		local x = list[_k]
		if x == nil then
			continue
		end
		table.insert(list, #list + 1, 7)
		if x == 7 then
			every = false
			break
		end
	end
	-- ▲ ReadonlyArray.every ▲
	return { found == nil, index, some, every }
end
local Queue = setmetatable({}, {
	__tostring = function()
		return "Queue"
	end,
})
Queue.__index = Queue
function Queue.new()
	local self = setmetatable({}, Queue)
	self:constructor()
	return self
end
function Queue:constructor()
	self.jobs = { 1, 2, 3 }
end
function Queue:run()
	local seen = {}
	local _list = self.jobs
	for _k = 1, #_list do
		local job = _list[_k]
		if job == nil then
			continue
		end
		table.insert(seen, job)
		table.remove(self.jobs, 1)
		table.insert(self.jobs, job * 10)
	end
	return { seen, self.jobs }
end
local function runQueue()
	return Queue.new():run()
end
-- the callback calls what adds to the list: a method, a function, or one that the list holds
local Pool = setmetatable({}, {
	__tostring = function()
		return "Pool"
	end,
})
Pool.__index = Pool
function Pool.new()
	local self = setmetatable({}, Pool)
	self:constructor()
	return self
end
function Pool:constructor()
	self.items = { 1, 2, 3 }
	self.left = 9
end
function Pool:add(item)
	local _original = self.left
	self.left -= 1
	if _original > 0 then
		table.insert(self.items, item * 10)
	end
end
function Pool:throughMethod()
	local _list = self.items
	for _k = 1, #_list do
		local item = _list[_k]
		if item == nil then
			continue
		end
		self:add(item)
	end
	local items = self.items
	for _k = 1, #items do
		local item = items[_k]
		if item == nil then
			continue
		end
		self:add(item)
	end
	return items
end
local function throughMethod()
	return Pool.new():throughMethod()
end
local function throughFunction()
	local list = { 1, 2 }
	local left = 9
	local function add(x)
		local _original = left
		left -= 1
		if _original > 0 then
			table.insert(list, x)
		end
	end
	for _k = 1, #list do
		local x = list[_k]
		if x == nil then
			continue
		end
		add(x)
	end
	for _k = 1, #list do
		local _v = list[_k]
		if _v == nil then
			continue
		end
		add(_v, _k - 1, list)
	end
	return list
end
local function throughCallbacks()
	local listeners = {}
	local plain = {}
	local left = 9
	local function again()
		local _original = left
		left -= 1
		if _original > 0 then
			table.insert(plain, again)
		end
	end
	local function listen()
		local _original = left
		left -= 1
		if _original > 0 then
			table.insert(listeners, {
				run = listen,
			})
		end
	end
	table.insert(plain, again)
	for _k = 1, #plain do
		local run = plain[_k]
		if run == nil then
			continue
		end
		run()
	end
	table.insert(listeners, {
		run = listen,
	})
	for _k = 1, #listeners do
		local listener = listeners[_k]
		if listener == nil then
			continue
		end
		listener.run()
	end
	for _k = 1, #listeners do
		local _param = listeners[_k]
		if _param == nil then
			continue
		end
		local run = _param.run
		run()
	end
	return { #plain, #listeners }
end
local function byIndex()
	local list = { 1, 2 }
	for _k = 1, #list do
		local x = list[_k]
		if x == nil then
			continue
		end
		local i = _k - 1
		if i < 9 then
			list[i + 2] = x + 1
		end
	end
	local same = { 1, 2 }
	for _k, x in same do
		local i = _k - 1
		same[i + 1] = x * 2
	end
	local _length = #list
	local _array = table.move(list, 1, _length, 1, {})
	table.move(same, 1, #same, _length + 1, _array)
	return _array
end
-- the loop goes on over the list it began with
local function replaced()
	local list = { 1, 2 }
	local seen = {}
	local _list = list
	for _k = 1, #_list do
		local x = _list[_k]
		if x == nil then
			continue
		end
		table.insert(seen, x)
		table.insert(list, x)
		list = { 7, 8, 9 }
	end
	return seen
end
return {
	forEach = forEach,
	values = values,
	searches = searches,
	throughFunction = throughFunction,
	throughCallbacks = throughCallbacks,
	byIndex = byIndex,
	replaced = replaced,
	Queue = Queue,
	runQueue = runQueue,
	Pool = Pool,
	throughMethod = throughMethod,
}
