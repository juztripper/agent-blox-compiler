const store = game.GetService("DataStoreService").GetDataStore("saves");
function attempt<T>(action: () => T) {
	return action();
}
export const read = Promise.promisify((key: string) => store.GetAsync(key)[0]);
export const level = attempt(() => {
	return [...store.GetAsync("level")];
});
export async function load() {
	return store.GetAsync("gold")[0];
}
