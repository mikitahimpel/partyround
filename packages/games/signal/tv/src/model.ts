import type { SignalView } from "@partyround/game-signal";
import { defineTvGameModel } from "@partyround/tv-ui/model";

import { signalBoard } from "./board.ts";
import { signalDemo } from "./demo.ts";

export const signalTvModel = defineTvGameModel<SignalView>({
  title: "Signal",
  board: signalBoard,
  demo: signalDemo,
});

export { signalBoard };
