const SUFFIXES = ["", "K", "M", "B", "T"];

export function abbreviate(value: number): string {
	let index = 0;
	let left = math.abs(value);
	while (left >= 1000 && index < SUFFIXES.size() - 1) {
		left /= 1000;
		index++;
	}
	const text = index === 0 ? `${math.floor(left)}` : "%.1f".format(left);
	return `${value < 0 ? "-" : ""}${text}${SUFFIXES[index]}`;
}

export function withCommas(value: number): string {
	const digits = tostring(math.floor(math.abs(value)));
	const parts: string[] = [];
	for (let last = digits.size(); last > 0; last -= 3) {
		parts.unshift(digits.sub(math.max(last - 2, 1), last));
	}
	return (value < 0 ? "-" : "") + parts.join(",");
}

export function formatTime(seconds: number): string {
	const hours = math.floor(seconds / 3600);
	const minutes = math.floor((seconds % 3600) / 60);
	const rest = math.floor(seconds % 60);
	const pad = (n: number) => "%02d".format(n);
	return hours > 0 ? `${hours}:${pad(minutes)}:${pad(rest)}` : `${minutes}:${pad(rest)}`;
}

export function titleCase(text: string): string {
	return text
		.split(" ")
		.map((word) => word.sub(1, 1).upper() + word.sub(2).lower())
		.join(" ");
}
