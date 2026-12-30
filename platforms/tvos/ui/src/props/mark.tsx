// A wildcard module declaration only works from a script file, which no import can reach.
// oxlint-disable-next-line typescript/triple-slash-reference
/// <reference path="./assets.d.ts" />
import { Image, type ImageSourcePropType } from "react-native";

import board from "@partyround/display-model/assets/marks/board.webp";
import partyround from "@partyround/display-model/assets/marks/partyround.webp";
import quiz from "@partyround/display-model/assets/marks/quiz.webp";
import signal from "@partyround/display-model/assets/marks/signal.webp";
import whoAmI from "@partyround/display-model/assets/marks/who-am-i.webp";
import type { MarkName } from "@partyround/display-model";

/** Every mark's bitmap, built by display-model's scripts/build-marks.sh. */
const markImages: Readonly<Record<MarkName, ImageSourcePropType>> = {
  "who-am-i": whoAmI,
  quiz,
  signal,
  board,
  partyround,
};

/** A game's enamel token or the PartyRound logo, drawn in a square box. */
export function Mark({ name, size }: { readonly name: MarkName; readonly size: number }) {
  return (
    <Image source={markImages[name]} style={{ width: size, height: size }} resizeMode="contain" />
  );
}
