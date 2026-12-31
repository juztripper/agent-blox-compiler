-- Compiled with roblox-ts v3.0.0
local TS = require(game:GetService("ReplicatedStorage"):WaitForChild("include"):WaitForChild("RuntimeLib"))
-- Switch statements: roblox-ts tests' switch.spec.ts (without the cases that need arrays, objects, `new` or
-- conditional expressions), plus hand-written cases.
return function()
	it("should support switch statements with fall through", function()
		local function foo(s)
			repeat
				local _fallthrough = false
				if s == "a" then
					_fallthrough = true
				end
				if _fallthrough or s == "b" then
					return 1
				end
				if s == "c" then
					return 2
				end
				if s == "d" then
					if true then
						break
					end
					_fallthrough = true
				end
				if _fallthrough or s == "e" then
					return 4
				end
				return -1
			until true
			return 3
		end
		expect(foo("a")).to.equal(1)
		expect(foo("d")).to.equal(3)
		expect(foo("f")).to.equal(-1)
	end)
	it("should support switch statements without fall through", function()
		local function bar(s)
			if s == "a" then
				return 1
			elseif s == "b" then
				return 2
			elseif s == "c" then
				return 3
			end
			return 4
		end
		expect(bar("a")).to.equal(1)
		expect(bar("d")).to.equal(4)
	end)
	it("should evaluate each case expression once", function()
		local evaluations = 0
		local function getCase(value)
			evaluations += 1
			return value
		end
		if 3 == getCase(1) or 3 == getCase(2) or 3 == getCase(3) then
		elseif 3 == getCase(4) then
		end
		expect(evaluations).to.equal(3)
	end)
	it("should evaluate the switch expression only once", function()
		local a = 1
		local matchedAfterMutation = false
		local function increaseA()
			a += 1
			return 0
		end
		local _exp = a
		if _exp == increaseA() then
		elseif _exp == 2 then
			matchedAfterMutation = true
		end
		expect(matchedAfterMutation).to.equal(false)
	end)
	it("should retain the original parameter when case expressions assign to it", function()
		local function assign(value)
			local _exp = value
			value = 2
			if _exp == value then
				return "two"
			else
				return "original"
			end
		end
		local function call(value)
			local function change()
				value = 2
				return 0
			end
			local _exp = value
			if _exp == change() then
				return "zero"
			elseif _exp == 2 then
				return "two"
			else
				return "original"
			end
		end
		expect(assign(1)).to.equal("original")
		expect(call(2)).to.equal("two")
	end)
	it("should preserve the operand when a shared case declaration shadows it", function()
		local function classify(value)
			local _exp = value
			repeat
				local _fallthrough = false
				local value
				if _exp == "a" then
					value = "inner"
					_fallthrough = true
				end
				if _fallthrough or _exp == "b" then
					return value
				end
				return "missing"
			until true
		end
		expect(classify("a")).to.equal("inner")
		expect(classify("missing")).to.equal("missing")
	end)
	it("should support switch statements with remaining empty conditions", function()
		local function bar(s)
			if s == "a" then
				return 1
			elseif s == "b" or s == "c" then
			end
			return 2
		end
		expect(bar("a")).to.equal(1)
		expect(bar("b")).to.equal(2)
	end)
	it("should support switch statements with context", function()
		local function bar(n)
			local x = 1
			local _exp = n
			local _original = x
			x += 1
			if _exp == _original then
				return -1
			else
				local _original_1 = x
				x += 1
				if _exp == _original_1 then
					return -2
				end
			end
			return 0
		end
		expect(bar(1)).to.equal(-1)
		expect(bar(3)).to.equal(0)
	end)
	it("should support switch statements with fallthrough and context", function()
		local function bar(n)
			local x = 1
			local _exp = n
			local _original = x
			x += 1
			local _matches = _exp == _original
			if not _matches then
				local _original_1 = x
				x += 1
				_matches = _exp == _original_1
			end
			if _matches then
				return -2
			end
			return 0
		end
		expect(bar(1)).to.equal(-2)
	end)
	it("should support switch statements with preceding statements", function()
		local function bar(n)
			local x = 1
			n += 1
			local _exp = n
			local _original = x
			x += 1
			local _matches = _exp == _original
			if not _matches then
				local _original_1 = x
				x += 1
				_matches = _exp == _original_1
			end
			if not _matches then
				local _original_1 = x
				x += 1
				_matches = _exp == _original_1
			end
			if not _matches then
				local _original_1 = x
				x += 1
				_matches = _exp == _original_1
			end
			if _matches then
				return -2
			end
			return 0
		end
		expect(bar(0)).to.equal(-2)
		expect(bar(4)).to.equal(0)
	end)
	it("should support switch statements with a boolean value", function()
		local function foo(n)
			if n >= 10 then
				return 10
			elseif n >= 5 then
				return 5
			elseif n >= 0 then
				return 0
			end
		end
		expect(foo(10)).to.equal(10)
		expect(foo(0)).to.equal(0)
	end)
	-- hand-written
	it("should support default clauses before cases, enum labels and hoisted declarations", function()
		local Shade = {
			Light = "light",
			Dark = "dark",
		}
		local getShade
		local function pick(color, shade, flag)
			local result = 0
			repeat
				local _fallthrough = false
				if color == 0 then
					result = 1
					break
				end
				local _case
				if color == 1 then
					_case = 1
				end
				if _case == nil then
					result = -1
					_fallthrough = true
				end
				if _fallthrough or _case == 1 then
					-- fallthrough into here
					result += 2
				end
			until true
			do
				local inner
				if shade == Shade.Light then
					inner = 5
					result += inner
				elseif shade == Shade.Dark then
					inner = 3
					result += inner
				end
			end
			if flag == true or flag == false then
				result *= 2
			end
			local _exp = getShade()
			repeat
			until true
			repeat
				result += 1
			until true
			return result
		end
		function getShade()
			return Shade.Dark
		end
		expect(pick(0, Shade.Light, true)).to.equal(13)
	end)
	it("should support breaks and returns through try statements inside switches", function()
		local function run(n)
			local out = 0
			repeat
				local _fallthrough = false
				if n == 1 then
					local _exitType, _returns = TS.try(function()
						out = 1
						return TS.TRY_BREAK
					end, function()
						out = 2
					end)
					if _exitType then
						break
					end
					out = 3
					_fallthrough = true
				end
				if _fallthrough or n == 2 then
					local _exitType, _returns = TS.try(function()
						return TS.TRY_RETURN, table.pack(out + 10)
					end, nil, function()
						out = 20
					end)
					if _exitType then
						return unpack(_returns, 1, _returns.n)
					end
				end
				error("unknown " .. tostring(n))
			until true
			return out
		end
		expect(run(1)).to.equal(1)
		expect(run(2)).to.equal(10)
	end)
end
