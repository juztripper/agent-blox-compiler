-- Compiled from src/shared/jsxComponentOrder.tsx
local TS = require(game:GetService("ReplicatedStorage"):WaitForChild("include"):WaitForChild("RuntimeLib"))
-- A component is read before the element's children are made. rbxts-rs 0.3.1 read the ones of an import after them.
local React = TS.import(script, game:GetService("ReplicatedStorage"), "shared", "react")
local Components = TS.import(script, game:GetService("ReplicatedStorage"), "shared", "components")
local _components = TS.import(script, game:GetService("ReplicatedStorage"), "shared", "components")
local registry = _components.registry
local Shapes = _components.Shapes
local function fromTable()
	Components.reset()
	local _exp = registry.Button
	local _exp_1 = { 1 }
	-- ▼ ReadonlyArray.map ▼
	local _newValue = table.create(#_exp_1)
	for _k, _v in _exp_1 do
		_newValue[_k] = Components.swap()
	end
	-- ▲ ReadonlyArray.map ▲
	local element = React.createElement(_exp, nil, #_newValue)
	return element.tag == Components.A
end
local function fromLet()
	Components.reset()
	local _exp = Components.Current
	local _exp_1 = { 1 }
	-- ▼ ReadonlyArray.map ▼
	local _newValue = table.create(#_exp_1)
	for _k, _v in _exp_1 do
		_newValue[_k] = Components.swap()
	end
	-- ▲ ReadonlyArray.map ▲
	local element = React.createElement(_exp, nil, #_newValue)
	return element.tag == Components.A
end
local function fromStatic()
	Shapes.Changing = Components.A
	local _exp = Shapes.Changing
	local _exp_1 = { 1 }
	-- ▼ ReadonlyArray.map ▼
	local _newValue = table.create(#_exp_1)
	for _k, _v in _exp_1 do
		Shapes.Changing = Components.B
		_newValue[_k] = Shapes.Changing
	end
	-- ▲ ReadonlyArray.map ▲
	local element = React.createElement(_exp, nil, #_newValue)
	return element.tag == Components.A
end
-- these can't change, so they need no local
local function fixed()
	local _exp = { 1 }
	-- ▼ ReadonlyArray.map ▼
	local _newValue = table.create(#_exp)
	for _k, n in _exp do
		_newValue[_k] = n + 1
	end
	-- ▲ ReadonlyArray.map ▲
	local _exp_1 = React.createElement(Components.B, nil, _newValue)
	local _exp_2 = { 1 }
	-- ▼ ReadonlyArray.map ▼
	local _newValue_1 = table.create(#_exp_2)
	for _k, n in _exp_2 do
		_newValue_1[_k] = n + 1
	end
	-- ▲ ReadonlyArray.map ▲
	return #{ _exp_1, React.createElement(Shapes.Fixed, nil, _newValue_1) }
end
return {
	fromTable = fromTable,
	fromLet = fromLet,
	fromStatic = fromStatic,
	fixed = fixed,
}
