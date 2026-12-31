-- Compiled from src/shared/exprnamed.ts
-- Cx::compile_expr_named: a chain compiled as the initializer of `const <name> = <chain>` names its temporary after
-- the variable, as roblox-ts does (`local _target = …`), numbered where the name is taken
local function simple()
	local _target = get("a")
	local target = _target and _target.b
	local r = target
	return r
end
local function taken()
	local _target = get("a")
	local target = _target and _target.b
	do
		local _target_1 = get("b")
		local _b = _target_1 and _target_1.b
		local target = _b and _b.c
		local r = target
		print(r)
	end
	return target
end
local function several()
	local _target = get("a")
	local target = _target and _target:m()
	local r1 = target
	local _target_1 = get("b")
	local _f = _target_1 and _target_1.f
	local target_1 = _f and _f()
	local r2 = target_1
	local _other = get("c")
	local other = _other and _other.b
	local r3 = other
	return { r1, r2, r3 }
end
local function siblings()
	do
		local _target = get("a")
		local target = _target and _target.b
		local r = target
		print(r)
	end
	do
		local _target = get("b")
		local target = _target and _target.b
		local r = target
		print(r)
	end
end
local function notChain()
	local target = get("x")
	local r = target
	return r
end
local function wrapped()
	local _result = get("a")
	local target = _result and _result.b
	local r1 = target
	local _result_1 = get("b")
	local other = _result_1 and _result_1.b
	local r2 = other
	return { r1, r2 }
end
local _target = get("t")
local target = _target and _target.b
local top = target
return {
	simple = simple,
	taken = taken,
	several = several,
	siblings = siblings,
	notChain = notChain,
	wrapped = wrapped,
	top = top,
}
