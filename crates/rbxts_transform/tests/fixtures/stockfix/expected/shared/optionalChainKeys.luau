-- Compiled with roblox-ts v3.0.0
-- A computed key's prerequisites in an optional chain. roblox-ts ran them before the receiver's nil check, so
-- `x?.[(kv = 1, "m")]?.()` ran `kv = 1` even when `x` was nil.
local kv = 0
local function keyPrerequisites(x)
	kv = 0
	local _x = x
	local _r
	if _x then
		kv = 1
		local _ = kv
		_r = _x.m
	end
	local r = _r and _r()
	return { r or -1, kv }
end
-- a receiver that is not optional: the key comes after it
local function keyAfterReceiver()
	local holder = {
		m = function()
			return "first"
		end,
	}
	local second = {
		m = function()
			return "second"
		end,
	}
	local _exp = holder
	holder = second
	local _ = holder
	local _r = _exp.m
	local r = _r and _r()
	return r
end
return {
	keyPrerequisites = keyPrerequisites,
	keyAfterReceiver = keyAfterReceiver,
}
