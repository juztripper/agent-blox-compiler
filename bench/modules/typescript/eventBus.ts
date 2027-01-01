export interface Events {
	coinsChanged: (userId: number, coins: number) => void;
	itemEquipped: (userId: number, itemId: string) => void;
	roundEnded: () => void;
}

type Listener = (...args: unknown[]) => void;

export class EventBus {
	private readonly listeners = new Map<keyof Events, Set<Listener>>();

	on<K extends keyof Events>(event: K, listener: Events[K]): () => void {
		let listeners = this.listeners.get(event);
		if (!listeners) {
			listeners = new Set();
			this.listeners.set(event, listeners);
		}
		listeners.add(listener as Listener);
		return () => {
			listeners.delete(listener as Listener);
		};
	}

	once<K extends keyof Events>(event: K, listener: Events[K]): () => void {
		const off = this.on(event, ((...args: unknown[]) => {
			off();
			(listener as Listener)(...args);
		}) as Events[K]);
		return off;
	}

	emit<K extends keyof Events>(event: K, ...args: Parameters<Events[K]>): void {
		this.listeners.get(event)?.forEach((listener) => listener(...args));
	}

	count(event: keyof Events): number {
		return this.listeners.get(event)?.size() ?? 0;
	}
}
