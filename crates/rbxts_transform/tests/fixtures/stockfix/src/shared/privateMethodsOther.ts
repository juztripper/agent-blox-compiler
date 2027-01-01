class Quiet {
	private text() {
		return "quiet";
	}
	say() {
		return this.text();
	}
}
export const Base: new () => { say(): string } = Quiet;
