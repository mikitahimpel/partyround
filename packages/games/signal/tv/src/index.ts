import type { SignalView } from "@partyround/game-signal";
import { defineTvGame } from "@partyround/tv-ui";

import { signalTvModel } from "./model.ts";
import { SignalStage } from "./stage.tsx";

export const signalTv = defineTvGame<SignalView>({ ...signalTvModel, Stage: SignalStage });

export { signalTvModel };
