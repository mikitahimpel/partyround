// See props/prop-images.ts: the wildcard declaration has to be referenced from here.
// oxlint-disable-next-line typescript/triple-slash-reference
/// <reference path="../props/assets.d.ts" />
import type { ImageSourcePropType } from "react-native";

import athens from "@partyround/display-model/assets/pictures/athens.webp";
import bat from "@partyround/display-model/assets/pictures/bat.webp";
import curie from "@partyround/display-model/assets/pictures/curie.webp";
import frida from "@partyround/display-model/assets/pictures/frida.webp";
import jupiter from "@partyround/display-model/assets/pictures/jupiter.webp";
import kettle from "@partyround/display-model/assets/pictures/kettle.webp";
import mars from "@partyround/display-model/assets/pictures/mars.webp";
import neptune from "@partyround/display-model/assets/pictures/neptune.webp";
import saturn from "@partyround/display-model/assets/pictures/saturn.webp";
import type { DemoPictureName } from "@partyround/display-model";

/** The demo's sample pictures, bundled so the demo plays with no server. */
export const demoPictureImages: Readonly<Record<DemoPictureName, ImageSourcePropType>> = {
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
