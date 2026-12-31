--!strict
type Listener = (...any) -> ()

local EventBus = {}
EventBus.__index = EventBus

export type EventBus = typeof(setmetatable({} :: { listeners: { [string]: { [Listener]: true? } } }, EventBus))

function EventBus.new(): EventBus
	return setmetatable({ listeners = {} }, EventBus)
end

function EventBus.on(self: EventBus, event: string, listener: Listener): () -> ()
	local listeners = self.listeners[event]
	if not listeners then
		listeners = {}
		self.listeners[event] = listeners
	end
	listeners[listener] = true
	return function()
		listeners[listener] = nil
	end
end

function EventBus.once(self: EventBus, event: string, listener: Listener): () -> ()
	local off: () -> ()
	off = self:on(event, function(...)
		off()
		listener(...)
	end)
	return off
end

function EventBus.emit(self: EventBus, event: string, ...: any)
	local listeners = self.listeners[event]
	if listeners then
		for listener in listeners do
			listener(...)
		end
	end
end

function EventBus.count(self: EventBus, event: string): number
	local count = 0
	for _ in self.listeners[event] or {} do
		count += 1
	end
	return count
end

return { EventBus = EventBus }
