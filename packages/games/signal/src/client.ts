import { defineClient } from "@partyround/game-core";
import { Signal } from "./definition";
import type { SignalView } from "./view/view-schema";

// The web screens for Signal come later; until then clients read the player view as is.
export type SignalModel = SignalView;

export const SignalClient = defineClient(Signal, (view: SignalView): SignalModel => view);
