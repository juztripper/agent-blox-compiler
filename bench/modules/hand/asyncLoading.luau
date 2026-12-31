--!strict
export type Profile = { coins: number, level: number }

local DEFAULT_PROFILE: Profile = { coins = 0, level = 1 }

local AsyncLoading = {}

-- Yields. Throws when every attempt failed.
function AsyncLoading.loadWithRetries<T>(load: () -> T, attempts: number?, delay: number?): T
	local maxAttempts = attempts or 3
	local wait = delay or 1
	local lastError
	for attempt = 1, maxAttempts do
		local success, result = pcall(load)
		if success then
			return result
		end
		lastError = result
		if attempt < maxAttempts and wait > 0 then
			task.wait(wait * attempt)
		end
	end
	error(`failed after {maxAttempts} attempts: {lastError}`, 0)
end

function AsyncLoading.loadProfile(userId: number, read: (key: string) -> Profile?): Profile
	local saved = AsyncLoading.loadWithRetries(function()
		return read(`player_{userId}`)
	end, 3, 0)
	local profile = table.clone(DEFAULT_PROFILE)
	if saved then
		for key, value in saved :: any do
			(profile :: any)[key] = value
		end
	end
	return profile
end

function AsyncLoading.loadAll(userIds: { number }, read: (key: string) -> Profile?): { [number]: Profile }
	local profiles: { [number]: Profile } = {}
	local left = #userIds
	local waiting = coroutine.running()
	local failure
	for _, userId in userIds do
		task.spawn(function()
			local success, result = pcall(AsyncLoading.loadProfile, userId, read)
			if success then
				profiles[userId] = result :: any
			else
				failure = failure or result :: any
			end
			left -= 1
			if left == 0 and coroutine.status(waiting) == "suspended" then
				task.spawn(waiting)
			end
		end)
	end
	if left > 0 then
		coroutine.yield()
	end
	if failure then
		error(failure, 0)
	end
	return profiles
end

return AsyncLoading
