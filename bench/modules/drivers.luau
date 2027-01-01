--!strict
-- drivers[module](M, n) returns one round of work of size n with the module M, the same for all three versions.
-- What a round returns is compared between them, and not looked at while the clock runs.
local drivers: { [string]: (M: any, n: number) -> () -> ...any } = {}

local function newRandom(seed: number)
	local state = seed
	return function()
		state = (state * 1103515245 + 12345) % 2147483648
		return state / 2147483648
	end
end

function drivers.asyncLoading(M, n)
	local ids = {}
	for i = 1, n do
		ids[i] = i
	end
	local saved = { coins = 5 }
	local reads = 0
	local function read(key: string)
		reads += 1
		if reads % 11 == 0 then
			error("busy, try again")
		end
		return if #key % 2 == 0 then saved else nil
	end
	return function()
		reads = 0
		local profiles = M.loadAll(ids, read)
		-- a promise in TypeScript. Nothing here waits, so it has its value already
		return if profiles.expect then (profiles :: any):expect() else profiles
	end
end

function drivers.buffs(M, n)
	local stats = { "speed", "damage", "defense" }
	local buffs = {}
	for i = 1, n do
		buffs[i] = { id = `b{i % 20}`, stat = stats[i % 3 + 1], factor = 0.1, stacks = 1, expiresAt = i % 20 }
	end
	return function()
		local expired = 0
		local list = M.BuffList.new(function()
			expired += 1
		end)
		for _, buff in buffs do
			list:apply(buff)
		end
		local sum = 0
		for now = 1, 20 do
			list:update(now)
			sum += list:getFactor("speed")
		end
		return expired, sum, list:size()
	end
end

function drivers.cameraShake(M, n)
	return function()
		local shaker = M.CameraShaker.new()
		for i = 1, n do
			shaker:shake(1, i / n)
		end
		local sum = Vector3.zero
		while shaker:isShaking() do
			sum += shaker:update(1 / 60)
		end
		return sum
	end
end

function drivers.chatFilter(M, n)
	local filter = M.ChatFilter.new({ "badword", "darn", "heck" })
	local some = { "hello", "b4dword", "world", "D@rn", "nice", "game" }
	local words = {}
	for i = 1, n do
		words[i] = some[i % 6 + 1]
	end
	local text = table.concat(words, " ")
	return function()
		return filter:filter(text), filter:canSend(1, text, 0)
	end
end

function drivers.cooldowns(M, n)
	local now = 0
	local cooldowns = M.Cooldowns.new({ dash = 3, jump = 1, heal = 20 }, function()
		return now
	end)
	return function()
		local used = 0
		for i = 1, n do
			now += 0.01
			if cooldowns:use(i % 50, "dash") then
				used += 1
			end
			if cooldowns:use(i % 50, "heal") then
				used += 1
			end
			cooldowns:reduceAll(i % 50, 0.1)
		end
		now += 1000
		return used
	end
end

function drivers.damage(M, n)
	local elements = { "physical", "fire", "ice", "poison" }
	local hits = {}
	for i = 1, n do
		hits[i] = { element = elements[i % 4 + 1], amount = i % 17 + 1, critical = if i % 5 == 0 then true else nil }
	end
	return function()
		local target = {
			health = 1e9,
			shield = 50,
			armor = 30,
			resistances = { fire = 0.3, ice = 0.95 },
			immunities = { poison = true },
		}
		return M.applyHits(target, hits), target
	end
end

function drivers.dialog(M, n)
	local tree = {
		start = {
			speaker = "Bob",
			text = "Hi {name}!",
			choices = {
				{ text = "bye" },
				{ text = "a", next = "start", requires = { coins = 1 } },
				{ text = "b", next = "start", requires = { flag = "x" } },
				{ text = "c", next = "start", sets = "x" },
			},
		},
	}
	return function()
		local context = { playerName = "Al", coins = 1e9, flags = {} }
		local dialog = M.Dialog.new(tree, context)
		local line
		for _ = 1, n do
			line = dialog:getLine()
			dialog:choose(1)
			dialog:choose(2)
		end
		dialog:choose(9)
		dialog:choose(0)
		return line, dialog:isOver(), context
	end
end

function drivers.economy(M, n)
	local random = newRandom(7)
	local transactions = {}
	for i = 1, n do
		transactions[i] = { userId = i % 40, source = `s{i % 12}`, amount = random() * 1000 // 1 - 300, time = i }
	end
	return function()
		local report = M.createReport(transactions, n // 4)
		return report, M.toText(report)
	end
end

function drivers.eventBus(M, n)
	local bus = M.EventBus.new()
	local sum = 0
	for _ = 1, n do
		bus:on("coinsChanged", function(_, coins: number)
			sum += coins
		end)
	end
	return function()
		sum = 0
		for i = 1, 100 do
			bus:emit("coinsChanged", i, 5)
		end
		bus:once("roundEnded", function()
			sum += 1
		end)
		bus:emit("roundEnded")
		bus:emit("roundEnded")
		return sum, bus:count("coinsChanged"), bus:count("roundEnded")
	end
end

function drivers.formatting(M, n)
	return function()
		local a, b, c, d
		for i = 1, n do
			a = M.abbreviate(i * 123.4)
			b = M.withCommas(-i * 98765)
			c = M.formatTime(i * 37)
			d = M.titleCase("hello bIG world")
		end
		return a, b, c, d
	end
end

function drivers.inventory(M, n)
	local items = {}
	for i = 1, 20 do
		items[`item{i}`] = { id = `item{i}`, maxStack = 10 + i, weight = i / 4 }
	end
	local ids = {}
	for i = 1, 20 do
		ids[i] = `item{i}`
	end
	return function()
		local inventory = M.createInventory(n)
		local left, count = 0, 0
		-- the second time fills the stacks that the first one left open
		for _ = 1, 2 do
			for _, id in ids do
				left += M.addItem(inventory, items[id], n // 2)
			end
		end
		for _, id in ids do
			count += M.countItem(inventory, id)
		end
		local weight = M.totalWeight(inventory, items)
		for i = 1, 5 do
			M.removeItem(inventory, ids[i], 3)
		end
		return left, count, weight, inventory
	end
end

function drivers.leaderboard(M, n)
	local random = newRandom(5)
	local entries = {}
	for i = 1, n do
		entries[i * 7] = { userId = i * 7, name = `p{i}`, score = random() * 100 // 1, updatedAt = i }
	end
	return function()
		return M.getRows(entries, 100, 7)
	end
end

function drivers.loot(M, n)
	local entries = {}
	for i = 1, 20 do
		entries[i] = {
			item = `i{i}`,
			weight = i,
			min = if i % 2 == 0 then 2 else nil,
			max = if i % 4 == 0 then 5 else nil,
		}
	end
	return function()
		return M.rollLoot(entries, n, 2, newRandom(4))
	end
end

function drivers.matchmaking(M, n)
	local random = newRandom(3)
	local regions = { "eu", "us", "asia" }
	local tickets = {}
	for i = 1, n do
		tickets[i] = {
			userId = i,
			rating = random() * 2000 // 1 + i / 10000,
			region = regions[i % 3 + 1],
			queuedAt = i % 30,
		}
	end
	return function()
		return M.findMatches(tickets, 8, 40)
	end
end

function drivers.migration(M, n)
	local items = {}
	for i = 1, n do
		items[i] = `i{i % 10}`
	end
	local save = { money = 5, items = items }
	return function()
		return M.migrate(save), M.migrate(nil)
	end
end

-- a maze of n cells
function drivers.pathfinding(M, n)
	local size = math.round(math.sqrt(n))
	local blocked = {}
	for y = 0, size - 1 do
		if y % 4 == 1 then
			for x = 0, size - 2 do
				blocked[y * size + x] = true
			end
		elseif y % 4 == 3 then
			for x = 1, size - 1 do
				blocked[y * size + x] = true
			end
		end
	end
	local grid = { width = size, height = size, blocked = blocked }
	local goal = { x = size - 1, y = size - 2 + size % 2 }
	return function()
		return M.findPath(grid, { x = 0, y = 0 }, goal)
	end
end

function drivers.projectiles(M, n)
	return function()
		local projectiles = {}
		for i = 1, n do
			local velocity = Vector3.new(100, i % 40, 0)
			projectiles[i] = M.spawnProjectile(Vector3.new(i, 50, 0), velocity, 0.5 + i % 10 / 10)
		end
		local center = Vector3.new(50, 50, 0)
		local removed, hits = 0, 0
		for _ = 1, 30 do
			removed += M.updateProjectiles(projectiles, 1 / 30)
			hits += #M.findHits(projectiles, center, 60)
		end
		return removed, hits, projectiles
	end
end

function drivers.quests(M, n)
	local goals = {}
	for i = 1, n do
		goals[i] = if i % 3 == 0
			then { kind = "collect", item = "ore", count = 500 }
			elseif i % 3 == 1 then { kind = "defeat", enemy = "orc", count = 600 }
			else { kind = "reach", level = 700 } :: any
	end
	local quest = { id = "q", goals = goals, reward = 5 }
	local events = {
		{ kind = "collected", item = "ore", amount = 2 },
		{ kind = "defeated", enemy = "orc" },
		{ kind = "leveled", level = 4 },
	} :: { any }
	return function()
		local state = M.startQuest(quest)
		for i = 1, 30 do
			state = M.updateQuest(quest, state, events[i % 3 + 1])
		end
		return M.percentDone(quest, state), state
	end
end

function drivers.serializer(M, n)
	local units = {}
	for i = 1, n do
		units[i] = { id = i, name = `unit{i}`, x = i, y = 2, z = 3, health = 100, alive = i % 2 == 0 }
	end
	return function()
		local data = M.serialize(units)
		return M.deserialize(data), M.checksum(data)
	end
end

function drivers.spatialHash(M, n)
	local random = newRandom(1)
	local bodies = {}
	for i = 1, n do
		bodies[i] = { id = i, x = random() * 400, z = random() * 400 }
	end
	local hash = M.SpatialHash.new(16)
	return function()
		hash:clear()
		for _, body in bodies do
			hash:insert(body)
		end
		local count, last = 0, nil
		for _, body in bodies do
			last = hash:query(body.x, body.z, 20)
			count += #last
		end
		return count, last
	end
end

function drivers.stateMachine(M, n)
	local states = { "idle", "patrol", "chase", "attack", "flee" }
	local enemies = {}
	for i = 1, n do
		enemies[i] = { state = "idle", health = 0, distance = 0, cooldown = 0, timeInState = 0 }
	end
	return function()
		for i, enemy in enemies do
			enemy.state = states[i % #states + 1]
			enemy.health = i % 120
			enemy.distance = i % 100
			enemy.cooldown = 0.2
			enemy.timeInState = i % 7
		end
		for _ = 1, 10 do
			for _, enemy in enemies do
				M.updateEnemy(enemy, 1 / 30)
			end
		end
		return enemies, M.describe(enemies[1])
	end
end

function drivers.tweens(M, n)
	local easings = { "linear", "quadOut", "backOut" }
	local sum, finished = 0, 0
	local function onUpdate(value: number)
		sum += value
	end
	local function onDone()
		finished += 1
	end
	local tweens = {}
	for i = 1, n do
		tweens[i] = {
			from = 0,
			to = i,
			duration = 0.5,
			easing = easings[i % 3 + 1],
			onUpdate = onUpdate,
			onDone = if i % 2 == 0 then onDone else nil,
		}
	end
	return function()
		sum, finished = 0, 0
		local queue = M.TweenQueue.new()
		for _, tween in tweens do
			queue:add(tween)
		end
		while queue:update(1 / 30) do
		end
		return sum, finished
	end
end

function drivers.uiList(M, n)
	local before, after = {}, {}
	for i = 1, n do
		local owned = i % 4 == 0
		before[i] = { id = `p{i}`, name = `Item {i}`, price = i, owned = owned }
		after[i] = { id = `p{i}`, name = `Item {i}`, price = if i % 10 == 0 then i + 1 else i, owned = owned }
	end
	local function onBuy() end
	return function()
		local shop = M.renderShop({ products = before, coins = 50, selected = "p3", onBuy = onBuy })
		return shop, M.changedRows(before, after)
	end
end

function drivers.waveSpawner(M, n)
	return function()
		local spawns = M.planWave(n, 4, 6, newRandom(9))
		return spawns, M.countByName(spawns)
	end
end

function drivers.weapons(M, n)
	local classes = { M.Rifle, M.Shotgun, M.ChargeRifle }
	return function()
		local damage, ammo = 0, 0
		for i = 1, n do
			local class = classes[i % 3 + 1]
			local weapon = class.new("a")
			for now = 1, 10 do
				if class == M.ChargeRifle then
					weapon:addCharge(0.3)
				end
				damage += weapon:fire(now)
			end
			ammo += weapon:getAmmo()
			weapon:reload()
		end
		return damage, ammo
	end
end

return drivers
