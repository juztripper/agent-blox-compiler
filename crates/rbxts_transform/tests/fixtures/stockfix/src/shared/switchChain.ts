// A switch whose clauses don't run into each other is an `if … elseif … else`.

enum Direction {
	Up,
	Down,
	Left,
}

export function groups(direction: Direction) {
	switch (direction) {
		case Direction.Up:
			return "up";
		case Direction.Down:
		case Direction.Left: {
			const text = "down or left";
			return text;
		}
		default:
			return "none";
	}
}

// every end of a clause: nothing is left of a `break` that ends it, also inside an `if`
export function ends(kind: string, flag: boolean) {
	const log: string[] = [];
	for (const round of [1, 2]) {
		switch (kind) {
			case "break":
				log.push("break");
				// the comment stays
				break;
			case "if":
				if (flag) {
					log.push("flag");
					break;
				} else {
					log.push("no flag");
					break;
				}
			case "continue":
				if (round === 1) continue;
				else break;
			case "throw":
				throw "thrown";
			case "nothing":
				break;
			default:
				log.push("default");
				if (flag) break;
		}
		log.push(`after ${round}`);
	}
	return log;
}

// the default runs when no case matches, wherever it stands
export function defaultFirst(kind: number) {
	switch (kind) {
		default:
			return "other";
		case 1:
			return "one";
		case 2:
			return "two";
	}
}

// labels run in order, and only until one matches
export function labels(kind: number) {
	const log: string[] = [];
	let count = 0;
	const test = (n: number) => {
		log.push(`test ${n}`);
		return n;
	};
	switch (kind) {
		case test(1):
			log.push("one");
			break;
		case count++:
			log.push(`zero ${count}`);
			break;
		case ++count:
			log.push(`two ${count}`);
			break;
		default:
			log.push(`default ${count}`);
	}
	return log;
}

export function conditions(n: number, text?: string) {
	switch (true) {
		case n > 10 && text !== undefined:
			return "both";
		case n > 10:
		case n < 0:
			return "far";
		case (text ?? "x") === "x":
			return "x";
		case !!n && !text:
			return "empty";
	}
	return "none";
}

// a clause changes the operand, and a variable and a function are shared between clauses
export function shared(kind: number) {
	const log: string[] = [];
	switch (kind) {
		case 1:
			kind = 2;
			let text = "one";
			log.push(describe());
			break;
		case 2:
			text = "two";
			log.push(describe());
			break;
		case 3:
			function describe() {
				return `${text} ${kind}`;
			}
			log.push("three");
	}
	return log;
}

// these keep the block that a `break` can leave
export function kept(kind: number, flag: boolean) {
	const log: string[] = [];
	switch (kind) {
		case 1:
			if (flag) break;
			log.push("one");
			break;
		case 2:
			log.push("two");
	}
	switch (kind) {
		case 1:
			log.push("falls");
		case 2:
			log.push("through");
	}
	return log;
}
