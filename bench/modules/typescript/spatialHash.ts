export interface Body {
	readonly id: number;
	x: number;
	z: number;
}

export class SpatialHash {
	private readonly cells = new Map<number, Body[]>();

	constructor(private readonly cellSize: number) {}

	private getKey(cellX: number, cellZ: number): number {
		return cellX * 73856093 + cellZ * 19349663;
	}

	clear(): void {
		this.cells.clear();
	}

	insert(body: Body): void {
		const key = this.getKey(math.floor(body.x / this.cellSize), math.floor(body.z / this.cellSize));
		const cell = this.cells.get(key);
		if (cell) {
			cell.push(body);
		} else {
			this.cells.set(key, [body]);
		}
	}

	query(x: number, z: number, radius: number): Body[] {
		const found: Body[] = [];
		const { cellSize, cells } = this;
		const radiusSquared = radius * radius;
		const minX = math.floor((x - radius) / cellSize);
		const maxX = math.floor((x + radius) / cellSize);
		const minZ = math.floor((z - radius) / cellSize);
		const maxZ = math.floor((z + radius) / cellSize);
		for (let cellX = minX; cellX <= maxX; cellX++) {
			for (let cellZ = minZ; cellZ <= maxZ; cellZ++) {
				const cell = cells.get(this.getKey(cellX, cellZ));
				if (!cell) continue;
				for (const body of cell) {
					const dx = body.x - x;
					const dz = body.z - z;
					if (dx * dx + dz * dz <= radiusSquared) found.push(body);
				}
			}
		}
		return found;
	}
}
