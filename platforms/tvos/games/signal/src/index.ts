import type { SignalView } from "@partyround/game-signal";
import { defineTvGame } from "@partyround/tvos-ui";

import { signalDisplay } from "@partyround/display-signal";
import { SignalStage } from "./stage.tsx";

export const signalTv = defineTvGame<SignalView>({ ...signalDisplay, Stage: SignalStage });
