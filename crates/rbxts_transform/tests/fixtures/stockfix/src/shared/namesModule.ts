// See names.tsx, which imports these.
export const type = 1;
export function end() {
	return type + 1;
}
export class table {
	show() {
		return "table's";
	}
}
export enum error {
	while = 4,
}
export let next = 5;
export const bump = () => {
	next++;
};
const nil = 6;
export { nil as repeat };
export const {
	local,
	or: [not],
} = { local: 7, or: [8] };
export default function until() {
	return end() + 1;
}
