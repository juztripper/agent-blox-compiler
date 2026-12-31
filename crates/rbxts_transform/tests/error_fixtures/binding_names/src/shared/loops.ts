// Loop variables that Luau can't have. roblox-ts checks the names of other variables, but crashed on `$i`, `end` and
// `$k` here.
for (let $i = 0; $i < 3; $i++) {
	print($i);
}
for (const [$k, end] of new Map([["a", 1]])) {
	print($k, end);
}
for (const [until] of "a b".gmatch("%a")) {
	print(until);
}
// names that hide a global are allowed where roblox-ts allows them (`stockfix/src/shared/loopNames.ts`)
for (let table = 0; table < 3; table++) {
	print(table);
}
// these already had the error
for (const [string, [next]] of new Map([["b", [1]]])) {
	print(string, next);
}
for (const type of [1, 2, 3]) {
	print(type);
}
for (const $x of [1, 2, 3]) {
	print($x);
}
let nil = 1;
print(nil);
