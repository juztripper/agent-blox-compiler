-- Compiled from src/shared/pushedMeanwhile.ts
-- The list methods visit the values that the list has when they start. roblox-ts visited the ones that the callback adds,
-- too, which could go on forever.
local function forEach()
	local list = { 1, 2, 3 }
	local calls = 0
	local _last = if getmetatable(list) == nil then table.maxn(list) else math.huge
	for _k, x in list do
		if _k > _last then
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
	local _last = if getmetatable(list) == nil then table.maxn(list) else math.huge
	for _k, x in list do
		if _k > _last then
			continue
		end
		table.insert(list, x)
		_newValue[_k] = x * 2
	end
	-- ▲ ReadonlyArray.map ▲
	-- ▼ ReadonlyArray.filter ▼
	local _newValue_1 = {}
	local _length = 0
	local _last_1 = if getmetatable(list) == nil then table.maxn(list) else math.huge
	for _k, x in list do
		if _k > _last_1 then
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
	local _last_2 = if getmetatable(list) == nil then table.maxn(list) else math.huge
	for _k, x in list do
		if _k > _last_2 then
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
	local _last = if getmetatable(list) == nil then table.maxn(list) else math.huge
	for _i, x in list do
		if _i > _last then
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
	local _last_1 = if getmetatable(list) == nil then table.maxn(list) else math.huge
	for _k, x in list do
		if _k > _last_1 then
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
	local _last_2 = if getmetatable(list) == nil then table.maxn(list) else math.huge
	for _k, x in list do
		if _k > _last_2 then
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
	return setmetatable({
		jobs = { 1, 2, 3 },
	}, Queue)
end
function Queue:constructor()
	self.jobs = { 1, 2, 3 }
end
function Queue:run()
	local seen = {}
	local _jobs = self.jobs
	local _last = if getmetatable(_jobs) == nil then table.maxn(_jobs) else math.huge
	for _k, job in _jobs do
		if _k > _last then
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
	return setmetatable({
		items = { 1, 2, 3 },
		left = 9,
	}, Pool)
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
	local _items = self.items
	local _last = if getmetatable(_items) == nil then table.maxn(_items) else math.huge
	for _k, item in _items do
		if _k > _last then
			continue
		end
		self:add(item)
	end
	local items = self.items
	local _last_1 = if getmetatable(items) == nil then table.maxn(items) else math.huge
	for _k, item in items do
		if _k > _last_1 then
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
	local _last = if getmetatable(list) == nil then table.maxn(list) else math.huge
	for _k, x in list do
		if _k > _last then
			continue
		end
		add(x)
	end
	local _last_1 = if getmetatable(list) == nil then table.maxn(list) else math.huge
	for _k, _v in list do
		if _k > _last_1 then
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
	local _last = if getmetatable(plain) == nil then table.maxn(plain) else math.huge
	for _k, run in plain do
		if _k > _last then
			continue
		end
		run()
	end
	table.insert(listeners, {
		run = listen,
	})
	local _last_1 = if getmetatable(listeners) == nil then table.maxn(listeners) else math.huge
	for _k, listener in listeners do
		if _k > _last_1 then
			continue
		end
		listener.run()
	end
	local _last_2 = if getmetatable(listeners) == nil then table.maxn(listeners) else math.huge
	for _k, _param in listeners do
		if _k > _last_2 then
			continue
		end
		local run = _param.run
		run()
	end
	return { #plain, #listeners }
end
local function byIndex()
	local list = { 1, 2 }
	local _last = if getmetatable(list) == nil then table.maxn(list) else math.huge
	for _k, x in list do
		if _k > _last then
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
	local _exp = list
	local _last = if getmetatable(_exp) == nil then table.maxn(_exp) else math.huge
	for _k, x in _exp do
		if _k > _last then
			continue
		end
		table.insert(seen, x)
		table.insert(list, x)
		list = { 7, 8, 9 }
	end
	return seen
end
-- what the callback calls isn't known here: a method of another file, or a function that somebody gave
local Shelf = setmetatable({}, {
	__tostring = function()
		return "Shelf"
	end,
})
Shelf.__index = Shelf
function Shelf.new(pool, sold)
	return setmetatable({
		pool = pool,
		sold = sold,
	}, Shelf)
end
function Shelf:constructor(pool, sold)
	self.pool = pool
	self.sold = sold
end
function Shelf:sell()
	local _items = self.pool.items
	local _last = if getmetatable(_items) == nil then table.maxn(_items) else math.huge
	for _k, item in _items do
		if _k > _last then
			continue
		end
		self.sold(item)
	end
	local _items_1 = self.pool.items
	-- ▼ ReadonlyArray.filter ▼
	local _newValue = {}
	local _length = 0
	local _last_1 = if getmetatable(_items_1) == nil then table.maxn(_items_1) else math.huge
	for _k, item in _items_1 do
		if _k > _last_1 then
			continue
		end
		self.sold(item)
		if item > 0 then
			_length += 1
			_newValue[_length] = item
		end
	end
	-- ▲ ReadonlyArray.filter ▲
	return _newValue
end
local function throughOthers()
	local pool = Pool.new()
	return Shelf.new(pool, function(item)
		return pool:add(item)
	end):sell()
end
-- a list that nothing else has, and one that has a place for each id
local function ownLists(list, call)
	-- ▼ ReadonlyArray.map ▼
	local doubles = table.create(#list)
	for _k, x in list do
		doubles[_k] = x * 2
	end
	-- ▲ ReadonlyArray.map ▲
	local results = {}
	local _last = if getmetatable(doubles) == nil then table.maxn(doubles) else math.huge
	for _k, x in doubles do
		if _k > _last then
			continue
		end
		table.insert(results, call(x))
	end
	local byId = {}
	byId[71] = 1
	byId[9001] = 2
	local sum = 0
	local _last_1 = if getmetatable(byId) == nil then table.maxn(byId) else math.huge
	for _k, x in byId do
		if _k > _last_1 then
			continue
		end
		local id = _k - 1
		local _readable = sum
		sum = _readable + call(x) * id
	end
	local _last_2 = if getmetatable(list) == nil then table.maxn(list) else math.huge
	for _k, x in list do
		if _k > _last_2 then
			continue
		end
		call(x)
	end
	local _length = #results
	local _array = table.move(results, 1, _length, 1, table.create(_length + 1))
	_array[_length + 1] = sum
	return _array
end
local function runOwnLists()
	return ownLists({ 1, 2 }, function(x)
		return x + 1
	end)
end
return {
	forEach = forEach,
	values = values,
	searches = searches,
	throughFunction = throughFunction,
	throughCallbacks = throughCallbacks,
	byIndex = byIndex,
	replaced = replaced,
	ownLists = ownLists,
	Queue = Queue,
	runQueue = runQueue,
	Pool = Pool,
	throughMethod = throughMethod,
	Shelf = Shelf,
	throughOthers = throughOthers,
	runOwnLists = runOwnLists,
}
