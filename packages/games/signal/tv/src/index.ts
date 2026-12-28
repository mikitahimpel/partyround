import type { SignalView } from "@partyround/game-signal";
import { defineTvGame } from "@partyround/tv-ui";

import { signalDisplay } from "@partyround/game-signal-display";
import { SignalStage } from "./stage.tsx";

export const signalTv = defineTvGame<SignalView>({ ...signalDisplay, Stage: SignalStage });
