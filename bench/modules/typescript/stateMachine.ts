export type State = "idle" | "patrol" | "chase" | "attack" | "flee";

export interface Enemy {
	state: State;
	health: number;
	distance: number;
	cooldown: number;
	timeInState: number;
}

interface Behavior {
	readonly enter?: (enemy: Enemy) => void;
	readonly update: (enemy: Enemy, dt: number) => State | undefined;
}

const behaviors: Record<State, Behavior> = {
	idle: {
		update: (enemy) => {
			if (enemy.distance < 40) return "chase";
			return enemy.timeInState > 2 ? "patrol" : undefined;
		},
	},
	patrol: {
		update: (enemy, dt) => {
			enemy.distance -= dt * 4;
			if (enemy.distance < 40) return "chase";
			return enemy.timeInState > 5 ? "idle" : undefined;
		},
	},
	chase: {
		update: (enemy, dt) => {
			enemy.distance -= dt * 16;
			if (enemy.health < 20) return "flee";
			if (enemy.distance < 5) return "attack";
			if (enemy.distance > 60) return "idle";
		},
	},
	attack: {
		enter: (enemy) => {
			enemy.cooldown = 0.5;
		},
		update: (enemy, dt) => {
			enemy.cooldown -= dt;
			if (enemy.health < 20) return "flee";
			if (enemy.distance > 8) return "chase";
			if (enemy.cooldown <= 0) {
				enemy.cooldown = 1;
				enemy.health -= 7;
			}
		},
	},
	flee: {
		update: (enemy, dt) => {
			enemy.distance += dt * 20;
			enemy.health += dt * 10;
			return enemy.distance > 80 ? "idle" : undefined;
		},
	},
};

export function changeState(enemy: Enemy, state: State): void {
	enemy.state = state;
	enemy.timeInState = 0;
	behaviors[state].enter?.(enemy);
}

export function updateEnemy(enemy: Enemy, dt: number): void {
	enemy.timeInState += dt;
	const nextState = behaviors[enemy.state].update(enemy, dt);
	if (nextState !== undefined && nextState !== enemy.state) changeState(enemy, nextState);
}

export function describe(enemy: Enemy): string {
	switch (enemy.state) {
		case "idle":
		case "patrol":
			return "calm";
		case "chase":
		case "attack":
			return `hostile (${math.floor(enemy.distance)} studs)`;
		case "flee":
			return "afraid";
	}
}
