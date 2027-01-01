--!strict
export type Cell = { x: number, y: number }
export type Grid = { width: number, height: number, blocked: { [number]: boolean } }
type Entry = { key: number, priority: number }

local DIRECTIONS: { Cell } = {
	{ x = 1, y = 0 },
	{ x = -1, y = 0 },
	{ x = 0, y = 1 },
	{ x = 0, y = -1 },
}

local function push(heap: { Entry }, entry: Entry)
	local priority = entry.priority
	local index = #heap + 1
	while index > 1 do
		local parent = index // 2
		local above = heap[parent]
		if above.priority <= priority then
			break
		end
		heap[index] = above
		index = parent
	end
	heap[index] = entry
end

local function pop(heap: { Entry }): Entry
	local top = heap[1]
	local size = #heap
	local last = heap[size]
	heap[size] = nil
	size -= 1
	if size == 0 then
		return top
	end
	local priority = last.priority
	local index = 1
	while true do
		local child = index * 2
		if child > size then
			break
		end
		local below = heap[child]
		if child < size then
			local other = heap[child + 1]
			if other.priority < below.priority then
				child += 1
				below = other
			end
		end
		if below.priority >= priority then
			break
		end
		heap[index] = below
		index = child
	end
	heap[index] = last
	return top
end

local Pathfinding = {}

function Pathfinding.findPath(grid: Grid, start: Cell, goal: Cell): { Cell }?
	local width, height, blocked = grid.width, grid.height, grid.blocked
	local goalX, goalY = goal.x, goal.y
	local goalKey = goalY * width + goalX
	local startKey = start.y * width + start.x
	local cameFrom: { [number]: number } = {}
	local costs = { [startKey] = 0 }
	local open: { Entry } = { { key = startKey, priority = 0 } }

	while #open > 0 do
		local key = pop(open).key
		if key == goalKey then
			local path: { Cell } = {}
			local current: number? = key
			while current do
				table.insert(path, { x = current % width, y = current // width })
				current = cameFrom[current]
			end
			-- from the goal to the start until here
			local size = #path
			for i = 1, size // 2 do
				path[i], path[size - i + 1] = path[size - i + 1], path[i]
			end
			return path
		end
		local x, y = key % width, key // width
		local cost = costs[key] + 1
		for _, direction in DIRECTIONS do
			local nextX = x + direction.x
			local nextY = y + direction.y
			if nextX < 0 or nextY < 0 or nextX >= width or nextY >= height then
				continue
			end
			local nextKey = nextY * width + nextX
			if blocked[nextKey] or cost >= (costs[nextKey] or math.huge) then
				continue
			end
			costs[nextKey] = cost
			cameFrom[nextKey] = key
			push(open, { key = nextKey, priority = cost + math.abs(goalX - nextX) + math.abs(goalY - nextY) })
		end
	end
	return nil
end

return Pathfinding
