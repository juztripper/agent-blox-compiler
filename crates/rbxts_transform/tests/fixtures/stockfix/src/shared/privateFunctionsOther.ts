export const keyOfOther = "readByKeyElsewhere";

export class Other {
	private readElsewhere(n: number) {
		return n * 2;
	}
	private readByKeyElsewhere() {
		return "elsewhere";
	}
	private readHere(n: number) {
		return n * 3;
	}
	run() {
		return `${this.readElsewhere(1)} ${this.readByKeyElsewhere()} ${this.readHere(1)}`;
	}
}
