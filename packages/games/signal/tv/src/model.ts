import type { SignalView } from "@partyround/game-signal";
import { defineTvGameModel } from "@partyround/tv-ui/model";

import { signalBoard } from "./board.ts";
import { signalDemo } from "./demo.ts";
import { signalEyebrow } from "./stage-model.ts";

export const signalTvModel = defineTvGameModel<SignalView>({
  eyebrow: signalEyebrow,
  title: "Signal",
  board: signalBoard,
  demo: signalDemo,
});

export { signalBoard };
