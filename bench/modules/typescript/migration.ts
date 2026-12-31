export interface SaveV3 {
	version: 3;
	wallet: { coins: number; gems: number };
	items: { id: string; count: number }[];
	settings: { music: boolean; sound: boolean };
}

type Save = Record<string, unknown> & { version: number };

const migrations: Record<number, (save: Save) => Save> = {
	1: (save) => ({
		version: 2,
		coins: save.money ?? 0,
		gems: 0,
		items: (save.items as string[] | undefined) ?? [],
	}),
	2: (save) => {
		const counts = new Map<string, number>();
		for (const id of save.items as string[]) counts.set(id, (counts.get(id) ?? 0) + 1);
		const items: SaveV3["items"] = [];
		for (const [id, count] of counts) items.push({ id, count });
		return {
			version: 3,
			wallet: { coins: save.coins, gems: save.gems },
			items,
			settings: { music: true, sound: true },
		};
	},
};

const LATEST_VERSION = 3;

export function migrate(raw: unknown): SaveV3 {
	if (!typeIs(raw, "table")) return createSave();
	let save = { version: 1, ...(raw as object) } as Save;
	while (save.version < LATEST_VERSION) {
		const migration = migrations[save.version];
		if (!migration) throw `no migration from version ${save.version}`;
		save = migration(save);
	}
	return save as unknown as SaveV3;
}

export function createSave(): SaveV3 {
	return { version: 3, wallet: { coins: 0, gems: 0 }, items: [], settings: { music: true, sound: true } };
}
