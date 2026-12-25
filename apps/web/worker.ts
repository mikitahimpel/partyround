// Not typechecked (tsconfig exclude): with checkJs, importing the emitted bundle would check it.
// @ts-expect-error SvelteKit emits this Worker during the Alchemy build command.
export { default } from "./.cloudflare/output/v1/workers/default/bundle/index.js";
