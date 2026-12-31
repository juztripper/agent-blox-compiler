export interface Profile {
	readonly coins: number;
	readonly level: number;
}

export interface LoadOptions {
	readonly attempts?: number;
	readonly delay?: number;
}

const DEFAULT_PROFILE: Profile = { coins: 0, level: 1 };

export async function loadWithRetries<T>(load: () => T, { attempts = 3, delay = 1 }: LoadOptions = {}): Promise<T> {
	let lastError: unknown;
	for (let attempt = 1; attempt <= attempts; attempt++) {
		try {
			return load();
		} catch (e) {
			lastError = e;
			if (attempt < attempts && delay > 0) await Promise.delay(delay * attempt);
		}
	}
	throw `failed after ${attempts} attempts: ${lastError}`;
}

export async function loadProfile(userId: number, read: (key: string) => Profile | undefined): Promise<Profile> {
	const saved = await loadWithRetries(() => read(`player_${userId}`), { delay: 0 });
	return { ...DEFAULT_PROFILE, ...saved };
}

export async function loadAll(
	userIds: readonly number[],
	read: (key: string) => Profile | undefined,
): Promise<Map<number, Profile>> {
	const profiles = new Map<number, Profile>();
	await Promise.all(
		userIds.map(async (userId) => {
			profiles.set(userId, await loadProfile(userId, read));
		}),
	);
	return profiles;
}
