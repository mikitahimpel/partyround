// Compiles the messages and runtime with the app's own Paraglide options.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { compile } from "@inlang/paraglide-js";
import { paraglideOptions } from "../paraglide.config.js";

// The generated server module trips strict type checks it was not written for.
const SERVER_MODULE = "./src/lib/paraglide/server.js";
const NO_CHECK = "// @ts-nocheck\n";

await compile(paraglideOptions);

if (existsSync(SERVER_MODULE)) {
  const source = readFileSync(SERVER_MODULE, "utf8");
  if (!source.startsWith(NO_CHECK)) writeFileSync(SERVER_MODULE, NO_CHECK + source);
}
