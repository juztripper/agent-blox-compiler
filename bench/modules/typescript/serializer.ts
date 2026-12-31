export interface Unit {
	readonly id: number;
	readonly name: string;
	readonly x: number;
	readonly y: number;
	readonly z: number;
	readonly health: number;
	readonly alive: boolean;
}

const FIXED_SIZE = 4 + 1 + 4 * 3 + 2 + 1;

export function serialize(units: readonly Unit[]): buffer {
	let size = 2;
	for (const unit of units) size += FIXED_SIZE + unit.name.size();
	const data = buffer.create(size);
	buffer.writeu16(data, 0, units.size());
	let offset = 2;
	for (const { id, name, x, y, z, health, alive } of units) {
		buffer.writeu32(data, offset, id);
		buffer.writeu8(data, offset + 4, name.size());
		buffer.writestring(data, offset + 5, name);
		offset += 5 + name.size();
		buffer.writef32(data, offset, x);
		buffer.writef32(data, offset + 4, y);
		buffer.writef32(data, offset + 8, z);
		buffer.writeu16(data, offset + 12, health);
		buffer.writeu8(data, offset + 14, alive ? 1 : 0);
		offset += 15;
	}
	return data;
}

export function deserialize(data: buffer): Unit[] {
	const units: Unit[] = [];
	const count = buffer.readu16(data, 0);
	let offset = 2;
	for (let i = 0; i < count; i++) {
		const id = buffer.readu32(data, offset);
		const nameSize = buffer.readu8(data, offset + 4);
		const name = buffer.readstring(data, offset + 5, nameSize);
		offset += 5 + nameSize;
		units.push({
			id,
			name,
			x: buffer.readf32(data, offset),
			y: buffer.readf32(data, offset + 4),
			z: buffer.readf32(data, offset + 8),
			health: buffer.readu16(data, offset + 12),
			alive: buffer.readu8(data, offset + 14) === 1,
		});
		offset += 15;
	}
	return units;
}

/** An Adler-32 checksum. */
export function checksum(data: buffer): number {
	let a = 1;
	let b = 0;
	for (let i = 0; i < buffer.len(data); i++) {
		a = (a + buffer.readu8(data, i)) % 65521;
		b = (b + a) % 65521;
	}
	return b * 65536 + a;
}
