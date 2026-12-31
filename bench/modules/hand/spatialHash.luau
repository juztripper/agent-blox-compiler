--!strict
export type Body = { id: number, x: number, z: number }

local SpatialHash = {}
SpatialHash.__index = SpatialHash

export type SpatialHash = typeof(setmetatable({} :: { cellSize: number, cells: { [number]: { Body } } }, SpatialHash))

local function getKey(cellX: number, cellZ: number): number
	return cellX * 73856093 + cellZ * 19349663
end

function SpatialHash.new(cellSize: number): SpatialHash
	return setmetatable({ cellSize = cellSize, cells = {} }, SpatialHash)
end

function SpatialHash.clear(self: SpatialHash)
	table.clear(self.cells)
end

function SpatialHash.insert(self: SpatialHash, body: Body)
	local cellSize, cells = self.cellSize, self.cells
	local key = getKey(body.x // cellSize, body.z // cellSize)
	local cell = cells[key]
	if cell then
		table.insert(cell, body)
	else
		cells[key] = { body }
	end
end

function SpatialHash.query(self: SpatialHash, x: number, z: number, radius: number): { Body }
	local found = {}
	local cellSize, cells = self.cellSize, self.cells
	local radiusSquared = radius * radius
	for cellX = (x - radius) // cellSize, (x + radius) // cellSize do
		for cellZ = (z - radius) // cellSize, (z + radius) // cellSize do
			local cell = cells[getKey(cellX, cellZ)]
			if cell then
				for _, body in cell do
					local dx = body.x - x
					local dz = body.z - z
					if dx * dx + dz * dz <= radiusSquared then
						table.insert(found, body)
					end
				end
			end
		end
	end
	return found
end

return { SpatialHash = SpatialHash }
