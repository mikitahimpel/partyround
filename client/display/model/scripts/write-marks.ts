// Writes every mark's SVG, and the logo's icon parts, into the folder given as the first
// argument. build-marks.sh runs it.
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { brandLayerSvg, brandMarkSvg, markNames, markSvg } from "../src/marks/marks.ts";

const outputDir = process.argv[2];
if (outputDir === undefined) {
  throw new Error("usage: write-marks.ts <output-dir>");
}

const write = (name: string, svg: string) => writeFileSync(join(outputDir, `${name}.svg`), svg);

for (const name of markNames) {
  write(name, markSvg(name));
}

// Icons the platform masks (iOS home screen, Apple TV) take the logo without its corners, and
// the Apple TV's layered icon takes it apart into the tile and the domes.
mkdirSync(join(outputDir, "icon"), { recursive: true });
write(join("icon", "partyround-square"), brandMarkSvg({ square: true }));
write(join("icon", "partyround-tile"), brandLayerSvg("tile"));
write(join("icon", "partyround-back-domes"), brandLayerSvg("back-domes"));
write(join("icon", "partyround-front-dome"), brandLayerSvg("front-dome"));
