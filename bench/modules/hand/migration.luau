--!strict
export type SaveV3 = {
	version: number,
	wallet: { coins: number, gems: number },
	items: { { id: string, count: number } },
	settings: { music: boolean, sound: boolean },
}

local migrations: { [number]: (save: any) -> any } = {
	[1] = function(save)
		return {
			version = 2,
			coins = save.money or 0,
			gems = 0,
			items = save.items or {},
		}
	end,
	[2] = function(save)
		local counts: { [string]: number } = {}
		for _, id in save.items do
			counts[id] = (counts[id] or 0) + 1
		end
		local items = {}
		for id, count in counts do
			table.insert(items, { id = id, count = count })
		end
		return {
			version = 3,
			wallet = { coins = save.coins, gems = save.gems },
			items = items,
			settings = { music = true, sound = true },
		}
	end,
}

local LATEST_VERSION = 3

local Migration = {}

function Migration.createSave(): SaveV3
	return {
		version = 3,
		wallet = { coins = 0, gems = 0 },
		items = {},
		settings = { music = true, sound = true },
	}
end

function Migration.migrate(raw: unknown): SaveV3
	if type(raw) ~= "table" then
		return Migration.createSave()
	end
	local save = table.clone(raw :: any)
	save.version = save.version or 1
	while save.version < LATEST_VERSION do
		local migration = migrations[save.version]
		if not migration then
			error(`no migration from version {save.version}`, 0)
		end
		save = migration(save)
	end
	return save
end

return Migration
