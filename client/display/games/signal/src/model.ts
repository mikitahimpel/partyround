import type { SignalView } from "@partyround/game-signal";
import { defineDisplayGameModel } from "@partyround/display-model";

import { signalBoard } from "./board.ts";
import { signalDemo } from "./demo.ts";
import { signalEyebrow } from "./stage-model.ts";

export const signalDisplay = defineDisplayGameModel<SignalView>({
  eyebrow: signalEyebrow,
  title: "Signal",
  board: signalBoard,
  demo: signalDemo,
});
