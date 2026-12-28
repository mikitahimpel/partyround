import type { DemoPictureName } from "@partyround/display-model";
import athens from "@partyround/display-model/assets/pictures/athens.webp";
import bat from "@partyround/display-model/assets/pictures/bat.webp";
import curie from "@partyround/display-model/assets/pictures/curie.webp";
import frida from "@partyround/display-model/assets/pictures/frida.webp";
import jupiter from "@partyround/display-model/assets/pictures/jupiter.webp";
import kettle from "@partyround/display-model/assets/pictures/kettle.webp";
import mars from "@partyround/display-model/assets/pictures/mars.webp";
import neptune from "@partyround/display-model/assets/pictures/neptune.webp";
import saturn from "@partyround/display-model/assets/pictures/saturn.webp";

// The same sample pictures the Apple TV bundles, so the demo looks alike on both screens.
export const demoPictureUrls: Readonly<Record<DemoPictureName, string>> = {
  athens,
  jupiter,
  saturn,
  neptune,
  mars,
  frida,
  bat,
  curie,
  kettle,
};
