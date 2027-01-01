export class Signal {
	/** Those who listen. */
	private listeners: Array<() => void> = [];
	constructor(readonly name: string) {}
	connect(listener: () => void) {
		this.listeners.push(listener);
	}
}
