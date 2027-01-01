-- Compiled from src/shared/inheritance.ts
-- extends, super calls, super methods, implicit constructors
local Derived, ImplicitDerived, EmptyDerived, AbstractDerived, FromCall, Implementer, SuperIndexed
local function useInheritance()
	print(Derived, ImplicitDerived, EmptyDerived, AbstractDerived, FromCall, Implementer, SuperIndexed)
end
local NestedSuper, SuperNotFirst, FromExpression, SuperMiddle
local function useMore()
	print(NestedSuper, SuperNotFirst, FromExpression, SuperMiddle)
end
local Base = setmetatable({}, {
	__tostring = function()
		return "Base"
	end,
})
Base.__index = Base
function Base.new(id)
	return setmetatable({
		id = id,
		name = "base",
	}, Base)
end
function Base:constructor(id)
	self.id = id
	self.name = "base"
end
function Base:greet(greeting)
	return `{greeting} {self.name}`
end
function Base.create(id)
	return id
end
function Base:count()
	return 1
end
do
	Derived = setmetatable({}, {
		__tostring = function()
			return "Derived"
		end,
		__index = Base,
	})
	Derived.__index = Derived
	function Derived.new(id, tag)
		local self = setmetatable({
			id = nil,
			name = nil,
			tag = nil,
			extra = nil,
		}, Derived)
		self:constructor(id, tag)
		return self
	end
	function Derived:constructor(id, tag)
		print("before super")
		Base.constructor(self, id)
		self.tag = tag
		self.extra = 1
		print("after super", self.extra)
	end
	function Derived:greet(greeting)
		return Base.greet(self, greeting) .. "!"
	end
	function Derived:count()
		return Base.count(self) + 1
	end
end
do
	ImplicitDerived = setmetatable({}, {
		__tostring = function()
			return "ImplicitDerived"
		end,
		__index = Derived,
	})
	ImplicitDerived.__index = ImplicitDerived
	function ImplicitDerived.new(...)
		local self = setmetatable({
			id = nil,
			name = nil,
			tag = nil,
			extra = nil,
			more = nil,
		}, ImplicitDerived)
		self:constructor(...)
		return self
	end
	function ImplicitDerived:constructor(...)
		Derived.constructor(self, ...)
		self.more = "x"
	end
end
do
	EmptyDerived = setmetatable({}, {
		__tostring = function()
			return "EmptyDerived"
		end,
		__index = Base,
	})
	EmptyDerived.__index = EmptyDerived
	function EmptyDerived.new(...)
		local self = setmetatable({}, EmptyDerived)
		self:constructor(...)
		return self
	end
	function EmptyDerived:constructor(...)
		Base.constructor(self, ...)
	end
end
do
	AbstractDerived = setmetatable({}, {
		__tostring = function()
			return "AbstractDerived"
		end,
		__index = Base,
	})
	AbstractDerived.__index = AbstractDerived
	function AbstractDerived:constructor(...)
		Base.constructor(self, ...)
	end
end
local function getBase()
	return Base
end
do
	local super = getBase()
	FromCall = setmetatable({}, {
		__tostring = function()
			return "FromCall"
		end,
		__index = super,
	})
	FromCall.__index = FromCall
	function FromCall.new()
		local self = setmetatable({}, FromCall)
		self:constructor()
		return self
	end
	function FromCall:constructor()
		super.constructor(self, 2)
	end
end
do
	Implementer = setmetatable({}, {
		__tostring = function()
			return "Implementer"
		end,
	})
	Implementer.__index = Implementer
	function Implementer.new()
		return setmetatable({}, Implementer)
	end
	function Implementer:constructor()
	end
	function Implementer:greet(greeting)
		return greeting
	end
end
do
	SuperIndexed = setmetatable({}, {
		__tostring = function()
			return "SuperIndexed"
		end,
		__index = Base,
	})
	SuperIndexed.__index = SuperIndexed
	function SuperIndexed.new(...)
		local self = setmetatable({}, SuperIndexed)
		self:constructor(...)
		return self
	end
	function SuperIndexed:constructor(...)
		Base.constructor(self, ...)
	end
	function SuperIndexed:greet(greeting)
		-- comment before the super call
		return Base.greet(self, greeting)
	end
end
do
	NestedSuper = setmetatable({}, {
		__tostring = function()
			return "NestedSuper"
		end,
		__index = Base,
	})
	NestedSuper.__index = NestedSuper
	function NestedSuper.new(flag)
		local self = setmetatable({
			id = nil,
			name = nil,
			field = nil,
		}, NestedSuper)
		self:constructor(flag)
		return self
	end
	function NestedSuper:constructor(flag)
		local function _initialize()
			self.field = "field"
		end
		if flag then
			Base.constructor(self, 1)
			_initialize()
		else
			Base.constructor(self, 2)
			_initialize()
		end
		print(self.field)
	end
	function NestedSuper:make()
		return Base.create(5)
	end
end
do
	SuperNotFirst = setmetatable({}, {
		__tostring = function()
			return "SuperNotFirst"
		end,
		__index = Base,
	})
	SuperNotFirst.__index = SuperNotFirst
	function SuperNotFirst.new(label)
		local self = setmetatable({
			id = nil,
			name = nil,
			label = nil,
		}, SuperNotFirst)
		self:constructor(label)
		return self
	end
	function SuperNotFirst:constructor(label)
		local id = 3
		Base.constructor(self, id)
		self.label = label
	end
end
local _class = setmetatable({}, {
	__tostring = function()
		return "Anonymous"
	end,
	__index = Base,
})
_class.__index = _class
function _class.new(...)
	local self = setmetatable({}, _class)
	self:constructor(...)
	return self
end
function _class:constructor(...)
	Base.constructor(self, ...)
end
local BaseExpression = _class
do
	FromExpression = setmetatable({}, {
		__tostring = function()
			return "FromExpression"
		end,
		__index = BaseExpression,
	})
	FromExpression.__index = FromExpression
	function FromExpression.new(...)
		local self = setmetatable({}, FromExpression)
		self:constructor(...)
		return self
	end
	function FromExpression:constructor(...)
		BaseExpression.constructor(self, ...)
	end
end
local NamedDefaultClass = setmetatable({}, {
	__tostring = function()
		return "NamedDefaultClass"
	end,
	__index = Base,
})
NamedDefaultClass.__index = NamedDefaultClass
function NamedDefaultClass.new()
	local self = setmetatable({}, NamedDefaultClass)
	self:constructor()
	return self
end
function NamedDefaultClass:constructor()
	Base.constructor(self, 4)
end
do
	SuperMiddle = setmetatable({}, {
		__tostring = function()
			return "SuperMiddle"
		end,
		__index = Base,
	})
	SuperMiddle.__index = SuperMiddle
	function SuperMiddle.new()
		local self = setmetatable({
			id = nil,
			name = nil,
			q = nil,
		}, SuperMiddle)
		self:constructor()
		return self
	end
	function SuperMiddle:constructor()
		-- before super
		Base.constructor(self, 1)
		self.q = 1
		-- set up
		print("x")
		-- trailing
	end
end
return {
	useInheritance = useInheritance,
	useMore = useMore,
	default = NamedDefaultClass,
}
