-- Compiled with roblox-ts v3.0.0
local TS = require(game:GetService("ReplicatedStorage"):WaitForChild("include"):WaitForChild("RuntimeLib"))
local _methods = TS.import(script, game:GetService("ReplicatedStorage"), "shared", "methods")
local plain = _methods.default
local adder = _methods.adder
local byName = _methods.byName
local constant = _methods.constant
local Holder = _methods.Holder
local later = _methods.later
local list = _methods.list
local makeAdder = _methods.makeAdder
local makers = _methods.makers
local maybe = _methods.maybe
local readonlyList = _methods.readonlyList
local Tools = _methods.Tools
print(adder:add(1), adder.arrow(1), adder:method(1), adder.free(1), adder.nested:first(1, 2), makeAdder(3):add(1))
print(Holder.new().adder:add(1), Holder.new().plain(1))
local _exp = list[1]:add(1)
local _exp_1 = constant:frozen(1)
local _exp_2 = readonlyList[1]:add(1)
local _exp_3 = byName.add:add(1)
local _result = maybe
if _result ~= nil then
	_result = _result:add(1)
end
print(_exp, _exp_1, _exp_2, _exp_3, _result, plain:add(1))
print(makers.make():add(1), (select(2, makers.several())):add(1), Tools.inner:add(1):more(2))
later():andThen(function(o)
	return print(o:add(1))
end)
return nil
