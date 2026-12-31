--!strict
export type State = "idle" | "patrol" | "chase" | "attack" | "flee"
export type Enemy = {
	state: State,
	health: number,
	distance: number,
	cooldown: number,
	timeInState: number,
}

type Behavior = {
	enter: ((enemy: Enemy) -> ())?,
	update: (enemy: Enemy, dt: number) -> State?,
}

local behaviors: { [State]: Behavior } = {
	idle = {
		update = function(enemy)
			if enemy.distance < 40 then
				return "chase"
			end
			return if enemy.timeInState > 2 then "patrol" else nil
		end,
	},
	patrol = {
		update = function(enemy, dt)
			enemy.distance -= dt * 4
			if enemy.distance < 40 then
				return "chase"
			end
			return if enemy.timeInState > 5 then "idle" else nil
		end,
	},
	chase = {
		update = function(enemy, dt)
			enemy.distance -= dt * 16
			if enemy.health < 20 then
				return "flee"
			elseif enemy.distance < 5 then
				return "attack"
			elseif enemy.distance > 60 then
				return "idle"
			end
			return nil
		end,
	},
	attack = {
		enter = function(enemy)
			enemy.cooldown = 0.5
		end,
		update = function(enemy, dt)
			enemy.cooldown -= dt
			if enemy.health < 20 then
				return "flee"
			elseif enemy.distance > 8 then
				return "chase"
			elseif enemy.cooldown <= 0 then
				enemy.cooldown = 1
				enemy.health -= 7
			end
			return nil
		end,
	},
	flee = {
		update = function(enemy, dt)
			enemy.distance += dt * 20
			enemy.health += dt * 10
			return if enemy.distance > 80 then "idle" else nil
		end,
	},
}

local function changeState(enemy: Enemy, state: State)
	enemy.state = state
	enemy.timeInState = 0
	local enter = behaviors[state].enter
	if enter then
		enter(enemy)
	end
end

local function updateEnemy(enemy: Enemy, dt: number)
	enemy.timeInState += dt
	local nextState = behaviors[enemy.state].update(enemy, dt)
	if nextState and nextState ~= enemy.state then
		changeState(enemy, nextState)
	end
end

local function describe(enemy: Enemy): string
	local state = enemy.state
	if state == "idle" or state == "patrol" then
		return "calm"
	elseif state == "chase" or state == "attack" then
		return `hostile ({math.floor(enemy.distance)} studs)`
	else
		return "afraid"
	end
end

return { changeState = changeState, updateEnemy = updateEnemy, describe = describe }
