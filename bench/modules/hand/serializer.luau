--!strict
export type Unit = { id: number, name: string, x: number, y: number, z: number, health: number, alive: boolean }

local FIXED_SIZE = 4 + 1 + 4 * 3 + 2 + 1

local Serializer = {}

function Serializer.serialize(units: { Unit }): buffer
	local size = 2
	for _, unit in units do
		size += FIXED_SIZE + #unit.name
	end
	local data = buffer.create(size)
	buffer.writeu16(data, 0, #units)
	local offset = 2
	for _, unit in units do
		local name = unit.name
		buffer.writeu32(data, offset, unit.id)
		buffer.writeu8(data, offset + 4, #name)
		buffer.writestring(data, offset + 5, name)
		offset += 5 + #name
		buffer.writef32(data, offset, unit.x)
		buffer.writef32(data, offset + 4, unit.y)
		buffer.writef32(data, offset + 8, unit.z)
		buffer.writeu16(data, offset + 12, unit.health)
		buffer.writeu8(data, offset + 14, if unit.alive then 1 else 0)
		offset += 15
	end
	return data
end

function Serializer.deserialize(data: buffer): { Unit }
	local count = buffer.readu16(data, 0)
	local units: { Unit } = table.create(count) :: any
	local offset = 2
	for i = 1, count do
		local id = buffer.readu32(data, offset)
		local nameSize = buffer.readu8(data, offset + 4)
		local name = buffer.readstring(data, offset + 5, nameSize)
		offset += 5 + nameSize
		units[i] = {
			id = id,
			name = name,
			x = buffer.readf32(data, offset),
			y = buffer.readf32(data, offset + 4),
			z = buffer.readf32(data, offset + 8),
			health = buffer.readu16(data, offset + 12),
			alive = buffer.readu8(data, offset + 14) == 1,
		}
		offset += 15
	end
	return units
end

-- An Adler-32 checksum.
function Serializer.checksum(data: buffer): number
	local a, b = 1, 0
	for i = 0, buffer.len(data) - 1 do
		a = (a + buffer.readu8(data, i)) % 65521
		b = (b + a) % 65521
	end
	return b * 65536 + a
end

return Serializer
