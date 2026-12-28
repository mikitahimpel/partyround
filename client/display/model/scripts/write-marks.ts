// Writes every mark's SVG, and the logo for the iOS home screen icon, into the folder given as
// the first argument. build-marks.sh runs it.
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { brandMarkSvg, markNames, markSvg } from "../src/marks/marks.ts";

const outputDir = process.argv[2];
if (outputDir === undefined) {
  throw new Error("usage: write-marks.ts <output-dir>");
}

const write = (name: string, svg: string) => writeFileSync(join(outputDir, `${name}.svg`), svg);

for (const name of markNames) {
  write(name, markSvg(name));
}

// The iOS home screen rounds the icon itself, so it takes the logo without its corners.
mkdirSync(join(outputDir, "icon"), { recursive: true });
write(join("icon", "partyround-square"), brandMarkSvg({ square: true }));
