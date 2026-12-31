// See liveExports.ts. JavaScript keeps a module's own exports, and those named here, over the ones of `export *`.
export let own = "own";
own += "!";
export { other as named } from "./liveStar";
export * from "./liveStar";
export default "default";
