-- Compiled from src/shared/setAndMapCallbacks.ts
for name in names do
	print(name)
end
for _v in names do
	print("one")
end
local _arg0 = function(name, again)
	print(name, again)
end
for _v in names do
	_arg0(_v, _v)
end
local _arg0_1 = function(name)
	if name == "a" then
		return
	end
	print(name)
end
for _v in names do
	_arg0_1(_v)
end
for _, count in counts do
	print(count)
end
for name, count in counts do
	print(name, count)
end
for name, count in counts do
	others[name] = count
end
for name, _ in counts do
	names[name] = true
end
local _arg0_2 = function(count, name, all)
	print(name, count, all)
end
for _k, _v in counts do
	_arg0_2(_v, _k, counts)
end
return nil
