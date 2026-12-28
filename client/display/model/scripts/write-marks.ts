// Writes every mark's SVG into the folder given as the first argument. build-marks.sh runs it.
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { markNames, markSvg } from "../src/marks/marks.ts";

const outputDir = process.argv[2];
if (outputDir === undefined) {
  throw new Error("usage: write-marks.ts <output-dir>");
}

for (const name of markNames) {
  writeFileSync(join(outputDir, `${name}.svg`), markSvg(name));
}
