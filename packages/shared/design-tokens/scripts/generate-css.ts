import { writeFileSync } from "node:fs";
import { renderCss } from "../src/css/render-css.ts";

const OUTPUT = new URL("../css/tokens.css", import.meta.url);

writeFileSync(OUTPUT, renderCss());
