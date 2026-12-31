// Loop variables that Luau can't have, or that would hide a global the compiled code calls. roblox-ts checks the names
// of other variables, but crashed on `$i`, `end` and `$k` here and let `table` through, so that `push` failed.
for (let $i = 0; $i < 3; $i++) {
	print($i);
}
for (let table = 0; table < 3; table++) {
	const list = [1];
	list.push(table);
}
for (const [$k, end] of new Map([["a", 1]])) {
	print($k, end);
}
for (const [string, [next]] of new Map([["b", [1]]])) {
	print(string, next);
}
for (const [until] of "a b".gmatch("%a")) {
	print(until);
}
// these already had the error
for (const $x of [1, 2, 3]) {
	print($x);
}
let nil = 1;
print(nil);
