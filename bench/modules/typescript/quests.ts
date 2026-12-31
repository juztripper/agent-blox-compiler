export type Goal =
	| { readonly kind: "collect"; readonly item: string; readonly count: number }
	| { readonly kind: "defeat"; readonly enemy: string; readonly count: number }
	| { readonly kind: "reach"; readonly level: number };

export interface Quest {
	readonly id: string;
	readonly goals: readonly Goal[];
	readonly reward: number;
}

export interface QuestState {
	readonly progress: readonly number[];
	readonly completed: boolean;
}

export type GameEvent =
	| { readonly kind: "collected"; readonly item: string; readonly amount: number }
	| { readonly kind: "defeated"; readonly enemy: string }
	| { readonly kind: "leveled"; readonly level: number };

const target = (goal: Goal) => (goal.kind === "reach" ? goal.level : goal.count);

function advance(goal: Goal, current: number, event: GameEvent): number {
	switch (goal.kind) {
		case "collect":
			return event.kind === "collected" && event.item === goal.item ? current + event.amount : current;
		case "defeat":
			return event.kind === "defeated" && event.enemy === goal.enemy ? current + 1 : current;
		case "reach":
			return event.kind === "leveled" ? math.max(current, event.level) : current;
	}
}

export function startQuest(quest: Quest): QuestState {
	return { progress: quest.goals.map(() => 0), completed: false };
}

export function updateQuest(quest: Quest, state: QuestState, event: GameEvent): QuestState {
	if (state.completed) return state;
	const progress = quest.goals.map((goal, i) => math.min(advance(goal, state.progress[i], event), target(goal)));
	const completed = quest.goals.every((goal, i) => progress[i] >= target(goal));
	return { ...state, progress, completed };
}

export function percentDone({ goals }: Quest, { progress }: QuestState): number {
	const sum = goals.reduce((total, goal, i) => total + progress[i] / target(goal), 0);
	return math.floor((sum / goals.size()) * 100);
}
